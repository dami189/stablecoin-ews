import { Router } from 'express';
import { pool } from '../db/connection';

export const healthRouter = Router();

healthRouter.get('/', async (req, res) => {
  let database = 'down';
  try {
    await pool.query('SELECT 1');
    database = 'connected';
  } catch (err) {
    database = 'down';
  }

  res.json({
    status: database === 'connected' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
    services: {
      database,
      redis: 'not_configured',     // Redis aún no está cableado en la app
      blockchain: 'not_configured' // RPC health check pendiente
    }
  });
});
