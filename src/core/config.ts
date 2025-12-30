import * as dotenv from 'dotenv';
dotenv.config();

export const config = {
    api: {
        key: process.env.SMARTAPI_API_KEY || '',
        clientCode: process.env.SMARTAPI_CLIENT_CODE || '',
        password: process.env.SMARTAPI_PASSWORD || '',
        totpToken: process.env.SMARTAPI_TOTP_TOKEN || '',
        scripMasterUrl: process.env.SCRIP_MASTER_URL || 'https://margincalculator.angelbroking.com/OpenAPI_Standard/v1/public/static/symbols/jsonFile.json'
    },
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
        streamKey: 'nse_feed',
        consumerGroup: 'archiver_group',
        consumerName: 'batch_archiver_1'
    },
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        name: process.env.DB_NAME || 'nse_data'
    },
    app: {
        workerCount: Number(process.env.WORKER_COUNT) || 5,
        symbolsPerWorker: Number(process.env.SYMBOLS_PER_WORKER) || 4000,
        batchSize: 2000,
        batchIntervalMs: 1000,
        maxReconnectionAttempts: 1000,
        initialBackoffMs: 5000,
        maxBackoffMs: 300000
    }
};
