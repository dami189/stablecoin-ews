-- Migration: 003_d3_automation.sql
-- Description: Campos para automatización del indicador D3

-- 1. Agregar campos a collateral_config
ALTER TABLE collateral_config 
ADD COLUMN IF NOT EXISTS last_attestation_url TEXT,
ADD COLUMN IF NOT EXISTS last_attestation_hash VARCHAR(64),
ADD COLUMN IF NOT EXISTS last_extraction_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS extraction_data JSONB,
ADD COLUMN IF NOT EXISTS extraction_confidence DECIMAL(3,2),
ADD COLUMN IF NOT EXISTS extraction_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS onchain_supply DECIMAL(30,0),
ADD COLUMN IF NOT EXISTS pdf_supply DECIMAL(30,0),
ADD COLUMN IF NOT EXISTS supply_discrepancy_pct DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS validation_status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS last_validation_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS auto_transparency_score INT,
ADD COLUMN IF NOT EXISTS auto_reserve_quality_score INT,
ADD COLUMN IF NOT EXISTS auto_d3_score DECIMAL(5,2),
ADD COLUMN IF NOT EXISTS requires_human_review BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS human_review_reason TEXT;

-- 2. Índices
CREATE INDEX IF NOT EXISTS idx_collateral_extraction_status ON collateral_config(extraction_status);
CREATE INDEX IF NOT EXISTS idx_collateral_validation_status ON collateral_config(validation_status);

-- 3. Tabla histórico
CREATE TABLE IF NOT EXISTS collateral_extraction_history (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    attestation_url TEXT,
    attestation_hash VARCHAR(64),
    extraction_data JSONB,
    extraction_confidence DECIMAL(3,2),
    extracted_at TIMESTAMP DEFAULT NOW(),
    validated_at TIMESTAMP,
    validation_result VARCHAR(20)
);

-- 4. Tabla alertas
CREATE TABLE IF NOT EXISTS collateral_discrepancy_alerts (
    id SERIAL PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL,
    alert_type VARCHAR(30) NOT NULL,
    pdf_value DECIMAL(30,0),
    onchain_value DECIMAL(30,0),
    discrepancy_pct DECIMAL(5,2),
    severity VARCHAR(10),
    acknowledged BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW()
);
