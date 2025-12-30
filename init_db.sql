-- Create hypertable for stock ticks
CREATE TABLE IF NOT EXISTS stock_ticks (
    time TIMESTAMPTZ NOT NULL,
    symbol TEXT NOT NULL,
    token TEXT NOT NULL,
    expiry TEXT,
    ltp NUMERIC,
    percentage_change NUMERIC,
    high NUMERIC,
    low NUMERIC,
    close NUMERIC,
    volume BIGINT,
    exch_feed_time TIMESTAMPTZ
);

-- Turn into a hypertable
SELECT create_hypertable('stock_ticks', 'time', if_not_exists => TRUE);

-- Create index for faster symbol-based queries
CREATE INDEX IF NOT EXISTS idx_stock_ticks_symbol ON stock_ticks (symbol, time DESC);
