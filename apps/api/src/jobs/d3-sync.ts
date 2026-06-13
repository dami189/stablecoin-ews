import { pool } from '../db/connection';
import { CircleScraper } from '../services/d3-automation/scrapers/circle-scraper';
import { extractAttestationData } from '../services/d3-automation/extractors/pdf-extractor';
import { validateCrossChain } from '../services/d3-automation/validators/cross-validator';
import { calculateD3FromAttestation } from '../services/d3-automation/calculators/d3-calculator';

interface StablecoinConfig {
  symbol: string;
  reportFrequencyScore: number;
  onchainVerifiablePct: number;
  collateralTypeScore: number;
}

const CONFIGS: StablecoinConfig[] = [
  { symbol: 'USDC', reportFrequencyScore: 85, onchainVerifiablePct: 30, collateralTypeScore: 95 },
  { symbol: 'USDT', reportFrequencyScore: 60, onchainVerifiablePct: 30, collateralTypeScore: 75 },
];

async function processUSDC() {
  const config = CONFIGS.find(c => c.symbol === 'USDC')!;
  console.log(`[D3Sync] Processing USDC...`);

  const scraper = new CircleScraper();
  
  try {
    await scraper.init();
    const result = await scraper.scrape();

    if (!result || !result.pdfBuffer) {
      console.log(`[D3Sync] No PDF found for USDC`);
      return;
    }

    // Verificar si es nuevo
    const existing = await pool.query(
      'SELECT last_attestation_hash FROM collateral_config WHERE symbol = $1',
      ['USDC']
    );

    if (existing.rows[0]?.last_attestation_hash === result.hash) {
      console.log(`[D3Sync] USDC attestation unchanged`);
      return;
    }

    // Extraer datos con Claude
    const extracted = await extractAttestationData(result.pdfBuffer);
    if (!extracted) {
      await pool.query(
        `UPDATE collateral_config SET 
          extraction_status = 'failed',
          requires_human_review = true,
          human_review_reason = 'LLM extraction failed'
        WHERE symbol = 'USDC'`
      );
      return;
    }

    // Validar contra blockchain
    const validation = await validateCrossChain('USDC', extracted.tokens_outstanding);

    // Calcular D3
    const d3 = calculateD3FromAttestation(extracted, config);

    // Guardar en DB
    await pool.query(
      `UPDATE collateral_config SET
        last_attestation_url = $1,
        last_attestation_hash = $2,
        last_extraction_at = NOW(),
        extraction_data = $3,
        extraction_confidence = $4,
        extraction_status = 'success',
        onchain_supply = $5,
        pdf_supply = $6,
        supply_discrepancy_pct = $7,
        validation_status = $8,
        last_validation_at = NOW(),
        auto_transparency_score = $9,
        auto_reserve_quality_score = $10,
        auto_d3_score = $11,
        requires_human_review = $12,
        human_review_reason = $13,
        updated_at = NOW()
      WHERE symbol = 'USDC'`,
      [
        result.url,
        result.hash,
        JSON.stringify(extracted),
        extracted.extraction_confidence,
        validation.onchainSupply,
        validation.pdfSupply,
        validation.discrepancyPct,
        validation.isValid ? 'valid' : 'discrepancy',
        d3.transparency,
        d3.reserveQuality,
        d3.d3Score,
        !validation.isValid || extracted.extraction_confidence < 0.8,
        validation.alerts.join('; ') || null,
      ]
    );

    console.log(`[D3Sync] ✅ USDC updated: D3=${d3.d3Score}`);

  } finally {
    await scraper.close();
  }
}

export async function runD3Sync() {
  console.log('[D3Sync] Starting D3 automation sync...');
  
  try {
    await processUSDC();
    // Agregar más stablecoins aquí
  } catch (error) {
    console.error('[D3Sync] Error:', error);
  }

  console.log('[D3Sync] Sync complete.');
}

// Para ejecutar manualmente
if (require.main === module) {
  runD3Sync().then(() => process.exit(0));
}
