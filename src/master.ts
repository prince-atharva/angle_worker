import { Worker } from 'worker_threads';
import * as path from 'path';
import { fetchNseSymbols, shardSymbols, logger } from './core/utils';
import { config } from './core/config';
import { Scrip } from './core/types';

class ClusterManager {
    private workers: Map<number, Worker> = new Map();

    async start() {
        logger.info('🚀 High-Throughput Cluster Starting (Target: %d Workers)', config.app.workerCount);
        try {
            const allSymbols = await fetchNseSymbols();
            const shards = shardSymbols(allSymbols, config.app.symbolsPerWorker);
            const numToSpawn = Math.min(shards.length, config.app.workerCount);

            for (let i = 0; i < numToSpawn; i++) {
                this.spawnWorker(i + 1, shards[i]);
            }
            this.setupHealthCheck();
        } catch (err: unknown) {
            logger.fatal('[Cluster] Failed to initialize: %s', (err as Error).message);
            process.exit(1);
        }
    }

    private spawnWorker(id: number, symbols: Scrip[]) {
        const workerPath = path.join(__dirname, 'worker.js');
        const worker = new Worker(workerPath, {
            workerData: {
                symbols,
                workerId: id,
                apiCredentials: {
                    api_key: config.api.key,
                    client_code: config.api.clientCode,
                    password: config.api.password,
                    totp_token: config.api.totpToken
                }
            }
        });

        worker.on('message', (msg: { type: string; message: string }) => {
            if (msg.type === 'error') logger.error('[Cluster] Worker %d Error: %s', id, msg.message);
        });

        worker.on('error', (err: Error) => logger.fatal('[Cluster] Worker %d Crashed: %s', id, err.message));

        worker.on('exit', (code: number) => {
            logger.warn('[Cluster] Worker %d Exited (Code: %d)', id, code);
            this.workers.delete(id);
            if (code !== 0) {
                logger.info('[Cluster] Auto-restarting Worker %d in 5s...', id);
                setTimeout(() => this.spawnWorker(id, symbols), 5000);
            }
        });

        this.workers.set(id, worker);
    }

    private setupHealthCheck() {
        setInterval(() => {
            logger.info('[Health] Cluster Status: %d Workers Active', this.workers.size);
        }, 10000);
    }
}

new ClusterManager().start();
