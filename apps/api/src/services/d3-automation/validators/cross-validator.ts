import { pool } from '../../../db/connection';

export interface ValidationResult {
  isValid: boolean;
  pdfSupply: number;
  onchainSupply: number;
  discrepancyPct: number;
  marketPrice: number;
  alerts: string[];
}

// Supply on-chain aproximado (se puede mejorar con The Graph)
async function getOnchainSupply(symbol: string): Promise<number> {
  // Por ahora usamos market_cap / price como aproximación
  const result = await pool.query(
    `SELECT market_cap, price FROM prices 
     WHERE symbol = $1 
     ORDER BY timestamp DESC LIMIT 1`,
    [symbol]
  );
  
  if (!result.rows[0]) return 0;
  
  const { market_cap, price } = result.rows[0];
  return market_cap / price;
}

export async function validateCrossChain(
  symbol: string,
  pdfTokensOutstanding: number
): Promise<ValidationResult> {
  const alerts: string[] = [];

  // 1. Obtener supply on-chain (aproximado)
  const onchainSupply = await getOnchainSupply(symbol);

  // 2. Calcular discrepancia
  const discrepancyPct = onchainSupply > 0
    ? Math.abs(((pdfTokensOutstanding - onchainSupply) / onchainSupply) * 100)
    : 100;

  // 3. Obtener precio de mercado
  const priceResult = await pool.query(
    `SELECT price FROM prices 
     WHERE symbol = $1 
     ORDER BY timestamp DESC LIMIT 1`,
    [symbol]
  );
  const marketPrice = priceResult.rows[0]?.price || 1.0;

  // 4. Generar alertas
  if (discrepancyPct > 5) {
    alerts.push(`CRITICAL: Supply discrepancy ${discrepancyPct.toFixed(2)}%`);
  } else if (discrepancyPct > 1) {
    alerts.push(`WARNING: Supply discrepancy ${discrepancyPct.toFixed(2)}%`);
  }

  if (marketPrice < 0.99) {
    alerts.push(`CRITICAL: De-peg detected (${marketPrice.toFixed(4)})`);
  } else if (marketPrice < 0.995) {
    alerts.push(`WARNING: Price deviation (${marketPrice.toFixed(4)})`);
  }

  return {
    isValid: discrepancyPct <= 1 && marketPrice >= 0.995,
    pdfSupply: pdfTokensOutstanding,
    onchainSupply,
    discrepancyPct,
    marketPrice,
    alerts,
  };
}
