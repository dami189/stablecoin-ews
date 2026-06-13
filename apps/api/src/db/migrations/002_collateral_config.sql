-- Tabla de configuración de colateral
CREATE TABLE IF NOT EXISTS collateral_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol VARCHAR(20) UNIQUE NOT NULL,
  collateral_type VARCHAR(50) NOT NULL,
  transparency_score INT NOT NULL CHECK (transparency_score >= 0 AND transparency_score <= 100),
  reserve_quality_score INT NOT NULL CHECK (reserve_quality_score >= 0 AND reserve_quality_score <= 100),
  backing_description TEXT,
  attestation_url TEXT,
  last_attestation_date DATE,
  auditor VARCHAR(100),
  updated_at TIMESTAMP DEFAULT NOW(),
  updated_by VARCHAR(100) DEFAULT 'system'
);

INSERT INTO collateral_config (symbol, collateral_type, transparency_score, reserve_quality_score, backing_description, attestation_url, auditor) VALUES
('USDC', 'fiat_cash_equivalents', 95, 95, '100% cash and short-term US treasuries', 'https://www.circle.com/en/transparency', 'Deloitte'),
('USDT', 'fiat_mixed', 70, 75, 'Cash, treasuries, corporate bonds, secured loans', 'https://tether.to/en/transparency/', 'BDO Italia'),
('DAI', 'crypto_overcollateralized', 100, 85, 'ETH, WBTC, stablecoins (150%+ collateral ratio)', 'https://daistats.com/', 'On-chain verifiable'),
('FRAX', 'hybrid_algorithmic', 90, 65, 'Partially algorithmic, partially collateralized', 'https://facts.frax.finance/', 'On-chain verifiable'),
('USDe', 'delta_neutral', 85, 70, 'ETH + short perpetual futures (delta neutral)', 'https://ethena.fi/', 'Various'),
('cUSD', 'crypto_overcollateralized', 100, 75, 'CELO, BTC, ETH, DAI in reserve', 'https://reserve.celo.org/', 'On-chain verifiable'),
('TUSD', 'fiat_cash', 90, 90, '100% USD in escrow accounts', 'https://www.tusd.io/transparency', 'The Network Firm'),
('USDP', 'fiat_cash', 95, 95, '100% cash and cash equivalents', 'https://paxos.com/attestations/', 'Withum'),
('PYUSD', 'fiat_cash', 95, 95, '100% USD deposits and treasuries', 'https://paxos.com/attestations/', 'Withum'),
('GUSD', 'fiat_cash', 95, 95, '100% USD in FDIC-insured banks', 'https://www.gemini.com/dollar', 'BPM LLP')
ON CONFLICT (symbol) DO NOTHING;
