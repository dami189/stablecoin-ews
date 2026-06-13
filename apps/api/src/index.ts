import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';

config();

import { healthRouter } from './routes/health';
import { stablecoinsRouter } from './routes/stablecoins';
import { scoresRouter } from './routes/scores';
import { alertsRouter } from './routes/alerts';
import { pricesRouter } from './routes/prices';
import { adminRouter } from './routes/admin';

import { startPriceSync } from './jobs/price-sync';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api/stablecoins', stablecoinsRouter);
app.use('/api/scores', scoresRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/prices', pricesRouter);
app.use('/api/admin', adminRouter);

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Stablecoin EWS API running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  startPriceSync();
});

export default app;
