import { pool } from '../../db/connection';

interface D2Result {
  score: number;
  components: {
    volume_ratio_score: number;
    liquidity_depth_score: number;
    redemption_capacity_score: number;
  };
  raw: {
    volume_24h: number;
    market_cap: number;
    volume_to_mcap_ratio: number;
    estimated_liquidity: number;
  };
}

// Volume/MCap ratio a score (mayor ratio = mejor liquidez)
function volumeRatioToScore(ratio: number): number {
  // ratio = volume_24h / market_cap
  // >10% = excelente liquidez
  // 5-10% = buena
  // 1-5% = aceptable
  // <1% = baja liquidez
  if (ratio >= 0.10) return 100;
  if (ratio >= 0.05) return 90;
  if (ratio >= 0.03) return 80;
  if (ratio >= 0.01) return 70;
  if (ratio >= 0.005) return 50;
  if (ratio >= 0.001) return 30;
  return 10;
}

// Liquidez estimada a score (basado en market cap)
function liquidityDepthToScore(marketCap: number): number {
  // Market cap como proxy de liquidez disponible
  // >$10B = máxima confianza
  // $1B-10B = alta
  // $100M-1B = media
  // <$100M = baja
  if (marketCap >= 10_000_000_000) return 100;
  if (marketCap >= 1_000_000_000) return 90;
  if (marketCap >= 500_000_000) return 80;
  if (marketCap >= 100_000_000) return 70;
  if (marketCap >= 50_000_000) return 60;
  if (marketCap >= 10_000_000) return 40;
  return 20;
}

// Capacidad de redención (volume vs market cap)
function redemptionCapacityToScore(volume: number, marketCap: number): number {
  // Si el volumen diario puede cubrir >5% del market cap = excelente
  // Significa que en teoría se puede redimir rápidamente
  const coverageRatio = volume / marketCap;
  if (coverageRatio >= 0.20) return 100;
  if (coverageRatio >= 0.10) return 90;
  if (coverageRatio >= 0.05) return 80;
  if (coverageRatio >= 0.02) return 70;
  if (coverageRatio >= 0.01) return 60;
  if (coverageRatio >= 0.005) return 40;
  return 20;
}

export async function calculateD2(symbol: string): Promise<D2Result | null> {
  const client = await pool.connect();
  
  try {
    const scResult = await client.query(
      'SELECT id FROM stablecoins WHERE UPPER(symbol) = UPPER($1)',
      [symbol]
    );
    
    if (scResult.rows.length === 0) return null;
    
    const stablecoinId = scResult.rows[0].id;
    
    // Obtener último registro de precio (incluye volume y market cap)
    const latestData = await client.query(
      'SELECT price_usd, volume_24h, market_cap FROM price_data WHERE stablecoin_id = $1 ORDER BY timestamp DESC LIMIT 1',
      [stablecoinId]
    );
    
    if (latestData.rows.length === 0) return null;
    
    const volume24h = parseFloat(latestData.rows[0].volume_24h || '0');
    const marketCap = parseFloat(latestData.rows[0].market_cap || '0');
    
    if (marketCap === 0) return null;
    
    const volumeToMcapRatio = volume24h / marketCap;
    
    // Calcular scores individuales
    const volumeRatioScore = volumeRatioToScore(volumeToMcapRatio);
    const liquidityDepthScore = liquidityDepthToScore(marketCap);
    const redemptionCapacityScore = redemptionCapacityToScore(volume24h, marketCap);
    
    // Score final D2 (weighted average)
    // Volume ratio: 35%, Liquidity depth: 35%, Redemption: 30%
    const finalScore = (volumeRatioScore * 0.35) + (liquidityDepthScore * 0.35) + (redemptionCapacityScore * 0.30);
    
    return {
      score: Math.round(finalScore * 100) / 100,
      components: {
        volume_ratio_score: volumeRatioScore,
        liquidity_depth_score: liquidityDepthScore,
        redemption_capacity_score: redemptionCapacityScore,
      },
      raw: {
        volume_24h: Math.round(volume24h),
        market_cap: Math.round(marketCap),
        volume_to_mcap_ratio: Math.round(volumeToMcapRatio * 10000) / 10000,
        estimated_liquidity: Math.round(volume24h * 0.1), // ~10% del volumen como liquidez inmediata
      }
    };
  } finally {
    client.release();
  }
}
