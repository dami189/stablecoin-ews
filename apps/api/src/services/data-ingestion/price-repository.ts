import { pool } from '../../db/connection';

interface PriceRecord {
  symbol: string;
  price_usd: number;
  volume_24h: number;
  market_cap: number;
  peg_deviation: number;
}

export async function savePriceData(prices: PriceRecord[]) {
  const client = await pool.connect();
  
  try {
    for (const price of prices) {
      // Get stablecoin_id
      const stablecoinResult = await client.query(
        'SELECT id FROM stablecoins WHERE symbol = $1',
        [price.symbol]
      );
      
      if (stablecoinResult.rows.length === 0) {
        console.warn(`Stablecoin ${price.symbol} not found in DB`);
        continue;
      }
      
      const stablecoinId = stablecoinResult.rows[0].id;
      
      // Insert price data
      await client.query(
        `INSERT INTO price_data (stablecoin_id, timestamp, price_usd, volume_24h, market_cap, source)
         VALUES ($1, NOW(), $2, $3, $4, 'coingecko')`,
        [stablecoinId, price.price_usd, price.volume_24h, price.market_cap]
      );
    }
    
    console.log(`💾 Saved ${prices.length} price records`);
  } finally {
    client.release();
  }
}

export async function getLatestPrices() {
  const result = await pool.query(`
    SELECT DISTINCT ON (s.symbol) 
      s.symbol, p.price_usd, p.volume_24h, p.market_cap, p.timestamp
    FROM price_data p
    JOIN stablecoins s ON p.stablecoin_id = s.id
    ORDER BY s.symbol, p.timestamp DESC
  `);
  
  return result.rows;
}
