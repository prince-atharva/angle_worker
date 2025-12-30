import { redis, db } from './core/services';
import { logger } from './core/utils';
import { config } from './core/config';
import { TickData } from './core/types';

class BatchArchiver {
    private isShuttingDown = false;
    private activeInserts = 0;

    constructor() {
        this.setup();
    }

    private async setup() {
        try {
            await redis.xgroup('CREATE', config.redis.streamKey, config.redis.consumerGroup, '0', 'MKSTREAM').catch((e: Error) => {
                if (!e.message.includes('BUSYGROUP')) throw e;
            });
            this.run();
        } catch (err: unknown) {
            logger.fatal('[Archiver] Setup Error: %s', (err as Error).message);
            process.exit(1);
        }
    }

    private async run() {
        while (!this.isShuttingDown) {
            if (this.activeInserts < 3) {
                this.processBatch().catch((e: Error) => logger.error('[Archiver] Error: %s', e.message));
            }
            await new Promise(r => setTimeout(r, 100));
        }
    }

    private async processBatch() {
        this.activeInserts++;
        try {
            const data = await redis.xreadgroup(
                'GROUP', config.redis.consumerGroup, config.redis.consumerName,
                'COUNT', config.app.batchSize,
                'STREAMS', config.redis.streamKey, '>'
            ) as unknown as [string, [string, string[]][]][];

            if (!data?.[0]?.[1]) return;

            const messages = data[0][1];
            const values: (string | number | null)[] = [];
            const placeholders: string[] = [];
            let pIdx = 1;

            for (const msg of messages) {
                const [id, fields] = msg;
                try {
                    const payload = fields[1];
                    if (!payload) continue;

                    const t: TickData = JSON.parse(payload);
                    values.push(
                        new Date().toISOString(),
                        t.symbol !== undefined ? String(t.symbol) : 'N/A',
                        t.token,
                        t.last_traded_price || t.ltp || 0,
                        t.change_percent || t.pc || 0,
                        t.high_price_day || t.h || 0,
                        t.low_price_day || t.l || 0,
                        t.close_price || t.c || 0,
                        t.vol_traded || t.v || 0,
                        t.exchange_timestamp ? new Date(t.exchange_timestamp).toISOString() : null
                    );
                    placeholders.push(`($${pIdx}, $${pIdx + 1}, $${pIdx + 2}, $${pIdx + 3}, $${pIdx + 4}, $${pIdx + 5}, $${pIdx + 6}, $${pIdx + 7}, $${pIdx + 8}, $${pIdx + 9})`);
                    pIdx += 10;
                } catch {
                    logger.error('[Archiver] JSON Parse Error');
                }
            }

            if (values.length) {
                await db.query(`INSERT INTO stock_ticks (time, symbol, token, ltp, percentage_change, high, low, close, volume, exch_feed_time) VALUES ${placeholders.join(',')}`, values);
                await redis.xack(config.redis.streamKey, config.redis.consumerGroup, ...messages.map(m => m[0]));
            }
        } catch (err: unknown) {
            logger.error('[Archiver] Batch Failure: %s', (err as Error).message);
        } finally {
            this.activeInserts--;
        }
    }

    public async shutdown() {
        this.isShuttingDown = true;
        while (this.activeInserts > 0) await new Promise(r => setTimeout(r, 100));
        await db.end();
        process.exit(0);
    }
}

const archiver = new BatchArchiver();
process.on('SIGTERM', () => archiver.shutdown());
process.on('SIGINT', () => archiver.shutdown());
