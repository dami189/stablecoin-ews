-- Stablecoin EWS Database Schema v2.2
-- Run: psql $DATABASE_URL < schema.sql

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Stablecoins master table
CREATE TABLE stablecoins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('fiat', 'crypto', 'hybrid', 'funded_rate')),
  chain VARCHAR(50) NOT NULL,
  contract_address VARCHAR(100),
  decimals INT DEFAULT 18,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Trust scores (time-series, main table)
CREATE TABLE trust_scores (
  id SERIAL PRIMARY KEY,
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  
  -- Core dimensions
  d1_price_stability FLOAT,
  d2_liquidity FLOAT,
  d3_collateral FLOAT,
  d4_governance FLOAT,
  d5_interconnectedness FLOAT,
  d6_confidence FLOAT,
  
  -- NEW: FMI metrics
  d3_7_banking_risk FLOAT,
  d4_10_legal_clarity FLOAT,
  d6_6_capital_flight FLOAT,
  
  -- Final calculation
  macro_multiplier FLOAT DEFAULT 1.0,
  final_score FLOAT NOT NULL,
  confidence_index FLOAT,
  alert_level VARCHAR(20) CHECK (alert_level IN ('green', 'yellow', 'orange', 'red', 'critical')),
  kill_switches_triggered TEXT[],
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_scores_stablecoin_time ON trust_scores(stablecoin_id, timestamp DESC);

-- 3. Price data (high frequency)
CREATE TABLE price_data (
  id SERIAL PRIMARY KEY,
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  price_usd DECIMAL(20, 8) NOT NULL,
  volume_24h DECIMAL(30, 2),
  market_cap DECIMAL(30, 2),
  source VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_price_stablecoin_time ON price_data(stablecoin_id, timestamp DESC);

-- 4. Liquidity data
CREATE TABLE liquidity_data (
  id SERIAL PRIMARY KEY,
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  total_liquidity_usd DECIMAL(30, 2),
  dex_liquidity_usd DECIMAL(30, 2),
  cex_liquidity_usd DECIMAL(30, 2),
  lcr FLOAT, -- Liquidity Coverage Ratio
  smr FLOAT, -- Stablecoin Maturity Ratio
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_liquidity_stablecoin_time ON liquidity_data(stablecoin_id, timestamp DESC);

-- 5. Banking counterparties (D3.7)
CREATE TABLE banking_counterparties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stablecoin_id UUID REFERENCES stablecoins(id),
  bank_name VARCHAR(255) NOT NULL,
  bank_country VARCHAR(50),
  reserve_percentage FLOAT,
  cds_spread_bps INT,
  credit_rating VARCHAR(10),
  tier1_capital_ratio FLOAT,
  fdic_coverage_pct FLOAT,
  asset_segregation BOOLEAN,
  last_updated TIMESTAMP DEFAULT NOW()
);

-- 6. Legal framework status (D4.10)
CREATE TABLE legal_framework (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stablecoin_id UUID REFERENCES stablecoins(id),
  jurisdiction VARCHAR(50) NOT NULL,
  classification VARCHAR(100),
  classification_score FLOAT,
  segregation_status VARCHAR(50),
  segregation_score FLOAT,
  redemption_rights VARCHAR(100),
  redemption_score FLOAT,
  resolution_regime VARCHAR(100),
  resolution_score FLOAT,
  last_updated TIMESTAMP DEFAULT NOW()
);

-- 7. Capital flight metrics (D6.6)
CREATE TABLE capital_flight_metrics (
  id SERIAL PRIMARY KEY,
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  region VARCHAR(50) NOT NULL,
  adoption_velocity FLOAT,
  outflow_velocity FLOAT,
  fx_correlation FLOAT,
  cross_border_volume DECIMAL(30, 2),
  risk_score FLOAT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_capital_flight_region ON capital_flight_metrics(stablecoin_id, region, timestamp DESC);

-- 8. Alerts
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  alert_level VARCHAR(20) NOT NULL,
  alert_type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  details JSONB,
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_alerts_stablecoin ON alerts(stablecoin_id, timestamp DESC);
CREATE INDEX idx_alerts_level ON alerts(alert_level, timestamp DESC);

-- 9. Kill switch events
CREATE TABLE kill_switch_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stablecoin_id UUID REFERENCES stablecoins(id),
  timestamp TIMESTAMP NOT NULL,
  kill_switch_id INT NOT NULL,
  kill_switch_name VARCHAR(100) NOT NULL,
  trigger_value FLOAT,
  threshold_value FLOAT,
  severity VARCHAR(20),
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 10. Macro indicators
CREATE TABLE macro_indicators (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP NOT NULL,
  fed_funds_rate FLOAT,
  vix FLOAT,
  ted_spread FLOAT,
  dxy_index FLOAT,
  btc_dominance FLOAT,
  crypto_fear_greed INT,
  source VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_macro_time ON macro_indicators(timestamp DESC);

-- 11. Webhook subscriptions
CREATE TABLE webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  webhook_url TEXT NOT NULL,
  api_key_hash VARCHAR(255),
  stablecoin_ids UUID[],
  alert_levels TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Seed initial stablecoins
INSERT INTO stablecoins (symbol, name, type, chain, contract_address) VALUES
('USDC', 'USD Coin', 'fiat', 'ethereum', '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'),
('USDT', 'Tether USD', 'fiat', 'ethereum', '0xdAC17F958D2ee523a2206206994597C13D831ec7'),
('DAI', 'Dai Stablecoin', 'crypto', 'ethereum', '0x6B175474E89094C44Da98b954EedeAC495271d0F'),
('FRAX', 'Frax', 'hybrid', 'ethereum', '0x853d955aCEf822Db058eb8505911ED77F175b99e'),
('USDe', 'Ethena USDe', 'funded_rate', 'ethereum', '0x4c9EDD5852cd905f086C759E8383e09bff1E68B3'),
('cUSD', 'Celo Dollar', 'crypto', 'celo', '0x765DE816845861e75A25fCA122bb6898B8B1282a'),
('TUSD', 'TrueUSD', 'fiat', 'ethereum', '0x0000000000085d4780B73119b644AE5ecd22b376'),
('USDP', 'Pax Dollar', 'fiat', 'ethereum', '0x8E870D67F660D95d5be530380D0eC0bd388289E1'),
('PYUSD', 'PayPal USD', 'fiat', 'ethereum', '0x6c3ea9036406852006290770BEdFcAbA0e23A0e8'),
('GUSD', 'Gemini Dollar', 'fiat', 'ethereum', '0x056Fd409E1d7A124BD7017459dFEa2F387b6d5Cd');
