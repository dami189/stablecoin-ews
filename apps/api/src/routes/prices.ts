import { Router } from 'express';
import { pool } from '../db/connection';

export const pricesRouter = Router();

// GET /api/prices/:symbol - Precios históricos de un stablecoin
pricesRouter.get('/:symbol', async (req, res) => {
  const { symbol } = req.params;
  const { limit = 100, from, to } = req.query;

  try {
    let query = `
      SELECT 
        p.timestamp,
        p.price_usd,
        p.volume_24h,
        p.market_cap,
        ABS(p.price_usd - 1) * 100 as peg_deviation
      FROM price_data p
      JOIN stablecoins s ON p.stablecoin_id = s.id
      WHERE UPPER(s.symbol) = UPPER($1)
    `;
    
    const params: any[] = [symbol];
    let paramIndex = 2;

    if (from) {
      query += ` AND p.timestamp >= $${paramIndex}`;
      params.push(from);
      paramIndex++;
    }

    if (to) {
      query += ` AND p.timestamp <= $${paramIndex}`;
      params.push(to);
      paramIndex++;
    }

    query += ` ORDER BY p.timestamp DESC LIMIT $${paramIndex}`;
    params.push(Number(limit));

    const result = await pool.query(query, params);

    res.json({
      symbol: symbol.toUpperCase(),
      count: result.rows.length,
      prices: result.rows
    });
  } catch (error) {
    console.error('Error fetching prices:', error);
    res.status(500).json({ error: 'Failed to fetch prices' });
  }
});

// GET /api/prices - Último precio de todos los stablecoins
pricesRouter.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT ON (s.symbol)
        s.symbol,
        s.name,
        s.type,
        p.price_usd,
        p.volume_24h,
        p.market_cap,
        p.timestamp,
        ABS(p.price_usd - 1) * 100 as peg_deviation
      FROM price_data p
      JOIN stablecoins s ON p.stablecoin_id = s.id
      ORDER BY s.symbol, p.timestamp DESC
    `);

    res.json({
      count: result.rows.length,
      prices: result.rows
    });
  } catch (error) {
    console.error('Error fetching prices:', error);
    res.status(500).json({ error: 'Failed to fetch prices' });
  }
});
