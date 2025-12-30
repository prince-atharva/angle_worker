export interface BestFiveData {
    flag: number;
    quantity: number;
    price: number;
    no_of_orders: number;
}

export interface RawBestFiveData {
    flag?: string | number;
    quantity?: string | number;
    price?: string | number;
    no_of_orders?: string | number;
}

export interface RawTickData extends Record<string, unknown> {
    exchange_type?: string | number;
    exchangeType?: string | number;
    best_5_buy_data?: RawBestFiveData[];
    best_5_sell_data?: RawBestFiveData[];
    last_traded_price?: string | number;
    ltp?: string | number;
    symbol?: string | number;
}

export interface TickData {
    symbol?: string | number;
    token: string;
    subscription_mode?: number;
    exchange_type?: number;
    sequence_number?: number;
    exchange_timestamp?: number;
    last_traded_price?: number;
    ltp?: number;
    last_traded_quantity?: number;
    avg_traded_price?: number;
    ap?: number;
    vol_traded?: number;
    v?: number;
    total_buy_quantity?: number;
    total_sell_quantity?: number;
    open_price_day?: number;
    high_price_day?: number;
    low_price_day?: number;
    close_price?: number;
    c?: number;
    last_traded_timestamp?: number;
    open_interest?: number;
    open_interest_change?: number;
    open_interest_change_percent?: number;
    upper_circuit?: number;
    lower_circuit?: number;
    fiftytwo_week_high?: number;
    fiftytwo_week_low?: number;
    best_5_buy_data?: BestFiveData[];
    best_5_sell_data?: BestFiveData[];
    h?: number;
    l?: number;
    pc?: number;
    change_percent?: number;
    high_price?: number;
    low_price?: number;
    volume?: number;
}

export interface Scrip {
    token: string;
    symbol: string;
    name: string;
    expiry: string;
    strike: string;
    lotsize: string;
    instrumenttype: string;
    exch_seg: string;
    tick_size: string;
}

export interface WorkerData {
    symbols: Scrip[];
    workerId: number;
    apiCredentials: {
        api_key: string;
        client_code: string;
        password: string;
        totp_token: string;
    };
}

export interface WebSocketV2 {
    reconnection: (type: string, delay: number, multiplier: number) => void;
    connect: () => Promise<void>;
    fetchData: (params: {
        correlationID: string;
        action: number;
        mode: number;
        exchangeType: number;
        tokens: string[];
    }) => void;
    on: (event: string, callback: (data: unknown) => void | Promise<void>) => void;
}
