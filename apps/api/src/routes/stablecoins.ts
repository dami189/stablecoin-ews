import { Router } from 'express';

export const stablecoinsRouter = Router();

// Stablecoins MVP - Decisión confirmada
const STABLECOINS = [
  { id: 'usdc', symbol: 'USDC', name: 'USD Coin', type: 'fiat', chain: 'ethereum', contract: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
  { id: 'usdt', symbol: 'USDT', name: 'Tether USD', type: 'fiat', chain: 'ethereum', contract: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
  { id: 'dai', symbol: 'DAI', name: 'Dai Stablecoin', type: 'crypto', chain: 'ethereum', contract: '0x6B175474E89094C44Da98b954EedeAC495271d0F' },
  { id: 'frax', symbol: 'FRAX', name: 'Frax', type: 'hybrid', chain: 'ethereum', contract: '0x853d955aCEf822Db058eb8505911ED77F175b99e' },
  { id: 'usde', symbol: 'USDe', name: 'Ethena USDe', type: 'funded_rate', chain: 'ethereum', contract: '0x4c9EDD5852cd905f086C759E8383e09bff1E68B3' },
  { id: 'cusd', symbol: 'cUSD', name: 'Celo Dollar', type: 'crypto', chain: 'celo', contract: '0x765DE816845861e75A25fCA122bb6898B8B1282a' },
  { id: 'tusd', symbol: 'TUSD', name: 'TrueUSD', type: 'fiat', chain: 'ethereum', contract: '0x0000000000085d4780B73119b644AE5ecd22b376' },
  { id: 'usdp', symbol: 'USDP', name: 'Pax Dollar', type: 'fiat', chain: 'ethereum', contract: '0x8E870D67F660D95d5be530380D0eC0bd388289E1' },
  { id: 'pyusd', symbol: 'PYUSD', name: 'PayPal USD', type: 'fiat', chain: 'ethereum', contract: '0x6c3ea9036406852006290770BEdFcAbA0e23A0e8' },
  { id: 'gusd', symbol: 'GUSD', name: 'Gemini Dollar', type: 'fiat', chain: 'ethereum', contract: '0x056Fd409E1d7A124BD7017459dFEa2F387b6d5Cd' },
];

// GET /api/stablecoins - List all
stablecoinsRouter.get('/', (req, res) => {
  res.json({
    count: STABLECOINS.length,
    stablecoins: STABLECOINS
  });
});

// GET /api/stablecoins/:id - Get one
stablecoinsRouter.get('/:id', (req, res) => {
  const stablecoin = STABLECOINS.find(s => s.id === req.params.id);
  if (!stablecoin) {
    return res.status(404).json({ error: 'Stablecoin not found' });
  }
  res.json(stablecoin);
});
