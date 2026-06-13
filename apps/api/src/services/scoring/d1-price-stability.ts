import { pool } from '../../db/connection';

interface D1Result {
  score: number;
  components: {
    peg_deviation_score: number;
    volatility_24h_score: number;
    volatility_7d_score: number;
  };
  raw: {
    current_price: number;
    peg_deviation_pct: number;
    volatility_24h: number;
    volatility_7d: number;
  };
}

function pegDeviationToScore(deviation: number): number {
  if (deviation <= 0.1) return 100;
  if (deviation <= 0.25) return 95;
  if (deviation <= 0.5) return 80;
  if (deviation <= 0.75) return 65;
  if (deviation <= 1.0) return 50;
  if (deviation <= 1.5) return 25;
  if (deviation <= 2.0) return 10;
  return 0;
}

function volatilityToScore(volatility: number): number {
  if (volatility <= 0.05) return 100;
  if (volatility <= 0.1) return 90;
  if (volatility <= 0.25) return 80;
  if (volatility <= 0.5) return 70;
  if (volatility <= 0.75) return 50;
  if (volatility <= 1.0) return 30;
  return 0;
}

export async function calculateD1(symbol: string): Promise<D1Result | null> {
  const client = await pool.connect();
  
  try {
    const scResult = await client.query(
      'SELECT id FROM stablecoins WHERE UPPER(symbol) = UPPER($1)',
      [symbol]
    );
    
    if (scResult.rows.length === 0) return null;
    
    const stablecoinId = scResult.rows[0].id;
    
    const currentPrice = await client.query(
      'SELECT price_usd FROM price_data WHERE stablecoin_id = $1 ORDER BY timestamp DESC LIMIT 1',
      [stablecoinId]
    );
    
    if (currentPrice.rows.length === 0) return null;
    
    const price = parseFloat(currentPrice.rows[0].price_usd);
    const pegDeviation = Math.abs(price - 1) * 100;
    
    const vol24h = await client.query(
      'SELECT STDDEV(price_usd) as volatility FROM price_data WHERE stablecoin_id = $1 AND timestamp > NOW() - INTERVAL \'24 hours\'',
      [stablecoinId]
    );
    
    const vol7d = await client.query(
      'SELECT STDDEV(price_usd) as volatility FROM price_data WHERE stablecoin_id = $1 AND timestamp > NOW() - INTERVAL \'7 days\'',
      [stablecoinId]
    );
    
    const volatility24h = parseFloat(vol24h.rows[0]?.volatility || '0') * 100;
    const volatility7d = parseFloat(vol7d.rows[0]?.volatility || '0') * 100;
    
    const pegScore = pegDeviationToScore(pegDeviation);
    const vol24hScore = volatilityToScore(volatility24h);
    const vol7dScore = volatilityToScore(volatility7d);
    
    const finalScore = (pegScore * 0.5) + (vol24hScore * 0.3) + (vol7dScore * 0.2);
    
    return {
      score: Math.round(finalScore * 100) / 100,
      components: {
        peg_deviation_score: pegScore,
        volatility_24h_score: vol24hScore,
        volatility_7d_score: vol7dScore,
      },
      raw: {
        current_price: price,
        peg_deviation_pct: Math.round(pegDeviation * 10000) / 10000,
        volatility_24h: Math.round(volatility24h * 10000) / 10000,
        volatility_7d: Math.round(volatility7d * 10000) / 10000,
      }
    };
  } finally {
    client.release();
  }
}
