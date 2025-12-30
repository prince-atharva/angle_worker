import { workerData } from 'worker_threads';
const { SmartAPI, WebSocketV2 } = require('smartapi-javascript');
import { authenticator } from 'otplib';
import { redis } from './core/services';
import { logger, formatTickData } from './core/utils';
import { config } from './core/config';
import { WorkerData, WebSocketV2, RawTickData } from './core/types';

const { symbols, workerId, apiCredentials } = workerData as WorkerData;

class WebSocketManager {
    private ws: WebSocketV2 | undefined;

    constructor() {
        this.connect();
    }

    private async connect() {
        try {
            const totp_code = authenticator.generate(apiCredentials.totp_token);
            const smart_api = new SmartAPI({ api_key: apiCredentials.api_key });
            const session = await smart_api.generateSession(
                apiCredentials.client_code,
                apiCredentials.password,
                totp_code
            );

            if (!session?.data?.jwtToken || !session?.data?.feedToken) {
                throw new Error('Invalid session data');
            }

            this.ws = new WebSocketV2({
                jwttoken: session.data.jwtToken,
                apikey: apiCredentials.api_key,
                clientcode: apiCredentials.client_code,
                feedtype: session.data.feedToken,
            }) as WebSocketV2;

            this.ws.reconnection('exponential', config.app.initialBackoffMs, 2);
            this.setupListeners();

            await new Promise(r => setTimeout(r, 2000));
            await this.ws.connect();
            this.onConnected();
        } catch (error: any) {
            logger.error('[Worker %d] Connection failed: %s', workerId, (error as Error).message);
            setTimeout(() => this.connect(), 5000);
        }
    }

    private onConnected() {
        logger.info('[Worker %d] WebSocket Connected', workerId);
        if (this.ws) {
            this.ws.fetchData({
                correlationID: `worker_${workerId}_sub`,
                action: 1,
                mode: 3,
                exchangeType: 1,
                tokens: ['3045']
            });
        }
    }

    private setupListeners() {
        if (!this.ws) return;

        this.ws.on('tick', async (data: unknown) => {
            const tick = data as RawTickData;
            if (!tick?.last_traded_price && !tick?.ltp) return;
            try {
                const formatted = formatTickData(tick);
                await redis.xadd(config.redis.streamKey, '*', 'data', JSON.stringify(formatted));
            } catch (err: unknown) {
                logger.error('[Worker %d] Tick Error: %s', workerId, (err as Error).message);
            }
        });

        this.ws.on('error', (err: unknown) => logger.error({ err }, '[Worker %d] WebSocket Error', workerId));
        this.ws.on('close', () => logger.warn('[Worker %d] WS Closed', workerId));
    }
}

new WebSocketManager();
