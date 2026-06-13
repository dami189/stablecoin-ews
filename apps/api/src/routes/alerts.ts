import { Router } from 'express';

export const alertsRouter = Router();

// GET /api/alerts - List all alerts
alertsRouter.get('/', async (req, res) => {
  const { stablecoin_id, level, from, to, limit = 50 } = req.query;
  
  // TODO: Implement real alerts from database
  res.json({
    count: 0,
    alerts: []
  });
});

// GET /api/alerts/:id - Get specific alert
alertsRouter.get('/:id', async (req, res) => {
  const { id } = req.params;
  
  // TODO: Implement
  res.status(404).json({ error: 'Alert not found' });
});

// POST /api/alerts/subscribe - Subscribe to webhook alerts
alertsRouter.post('/subscribe', async (req, res) => {
  const { webhook_url, stablecoin_ids, alert_levels } = req.body;
  
  // TODO: Implement webhook subscription
  res.json({
    subscription_id: 'sub_' + Date.now(),
    status: 'active',
    webhook_url,
    stablecoin_ids: stablecoin_ids || ['all'],
    alert_levels: alert_levels || ['yellow', 'orange', 'red', 'critical']
  });
});
