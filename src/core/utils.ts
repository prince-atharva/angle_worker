import pino from 'pino';
import axios from 'axios';
import { config } from './config';
import { Scrip, TickData, RawTickData, RawBestFiveData } from './types';

export const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    transport: {
        target: 'pino-pretty',
        options: { colorize: true, ignore: 'pid,hostname', translateTime: 'HH:MM:ss UTC' }
    }
});

export async function fetchNseSymbols(): Promise<Scrip[]> {
    try {
        const { data } = await axios.get<Scrip[]>(config.api.scripMasterUrl);
        return data.filter(s => s.exch_seg === 'NSE' && s.symbol.endsWith('-EQ'));
    } catch (error: any) {
        logger.error('[ScripMaster] Fetch failed: %s', error.message);
        throw error;
    }
}

export function shardSymbols(symbols: Scrip[], size: number): Scrip[][] {
    const chunks: Scrip[][] = [];
    for (let i = 0; i < symbols.length; i += size) {
        chunks.push(symbols.slice(i, i + size));
    }
    return chunks;
}

export function formatTickData(tick: RawTickData): TickData {
    const scaled = { ...tick } as unknown as Record<string, string | number | RawBestFiveData[] | undefined>;
    const exchangeType = tick.exchange_type || tick.exchangeType;
    const divisor = (exchangeType === 13 || exchangeType === '13') ? 10000000.0 : 100.0;

    const priceFields = [
        'last_traded_price', 'ltp', 'open_price_day', 'high_price_day', 'h',
        'low_price_day', 'l', 'close_price', 'c', 'avg_traded_price', 'ap',
        'upper_circuit', 'lower_circuit', 'fiftytwo_week_high', 'fiftytwo_week_low'
    ];

    const continuousFields = [
        'subscription_mode', 'exchange_type', 'sequence_number', 'exchange_timestamp',
        'last_traded_quantity', 'vol_traded', 'v', 'total_buy_quantity', 'total_sell_quantity',
        'last_traded_timestamp', 'open_interest', 'open_interest_change'
    ];

    priceFields.forEach(f => {
        if (scaled[f] !== undefined && scaled[f] !== null) {
            const v = Number(scaled[f]);
            if (!isNaN(v)) scaled[f] = v / divisor;
        }
    });

    ['best_5_buy_data', 'best_5_sell_data'].forEach(f => {
        const data = scaled[f];
        if (Array.isArray(data)) {
            scaled[f] = (data as RawBestFiveData[]).map((item: RawBestFiveData) => ({
                flag: !isNaN(Number(item.flag)) ? Number(item.flag) : 0,
                quantity: !isNaN(Number(item.quantity)) ? Number(item.quantity) : 0,
                price: !isNaN(Number(item.price)) ? Number(item.price) / divisor : 0,
                no_of_orders: !isNaN(Number(item.no_of_orders)) ? Number(item.no_of_orders) : 0
            }));
        }
    });

    continuousFields.forEach(f => {
        if (scaled[f] !== undefined && scaled[f] !== null) {
            const v = Number(scaled[f]);
            if (!isNaN(v)) scaled[f] = v;
        }
    });

    return scaled as unknown as TickData;
}
