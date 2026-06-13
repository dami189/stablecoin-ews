import { Router } from 'express';
import { calculateD1 } from '../services/scoring/d1-price-stability';
import { calculateD2 } from '../services/scoring/d2-liquidity';
import { calculateD3 } from '../services/scoring/d3-collateral';

export const scoresRouter = Router();

scoresRouter.get('/:symbol', async (req, res) => {
  const { symbol } = req.params;
  
  try {
    const [d1, d2, d3] = await Promise.all([
      calculateD1(symbol),
      calculateD2(symbol),
      calculateD3(symbol),
    ]);
    
    if (!d1 && !d2 && !d3) {
      return res.status(404).json({ error: 'Stablecoin not found or no data' });
    }
    
    // Calcular score combinado (D1: 35%, D2: 30%, D3: 35%)
    const d1Score = d1?.score || 0;
    const d2Score = d2?.score || 0;
    const d3Score = d3?.score || 0;
    const finalScore = (d1Score * 0.35) + (d2Score * 0.30) + (d3Score * 0.35);
    
    let alertLevel = 'green';
    if (finalScore < 50) alertLevel = 'red';
    else if (finalScore < 65) alertLevel = 'orange';
    else if (finalScore < 80) alertLevel = 'yellow';
    
    res.json({
      symbol: symbol.toUpperCase(),
      timestamp: new Date().toISOString(),
      alert_level: alertLevel,
      final_score: Math.round(finalScore * 100) / 100,
      confidence_index: 0.5, // 3 de 6 dimensiones
      dimensions: {
        d1_price_stability: d1,
        d2_liquidity: d2,
        d3_collateral: d3,
        d4_governance: null,
        d5_interconnected: null,
        d6_confidence: null,
      },
    });
  } catch (error) {
    console.error('Error calculating score:', error);
    res.status(500).json({ error: 'Failed to calculate score' });
  }
});

scoresRouter.get('/', async (req, res) => {
  const symbols = ['USDC', 'USDT', 'DAI', 'FRAX', 'USDe', 'cUSD', 'TUSD', 'USDP', 'PYUSD', 'GUSD'];
  
  try {
    const scores = await Promise.all(
      symbols.map(async (symbol) => {
        const [d1, d2, d3] = await Promise.all([
          calculateD1(symbol),
          calculateD2(symbol),
          calculateD3(symbol),
        ]);
        const d1Score = d1?.score || 0;
        const d2Score = d2?.score || 0;
        const d3Score = d3?.score || 0;
        const finalScore = (d1Score * 0.35) + (d2Score * 0.30) + (d3Score * 0.35);
        
        return {
          symbol,
          d1_score: d1?.score || null,
          d2_score: d2?.score || null,
          d3_score: d3?.score || null,
          final_score: Math.round(finalScore * 100) / 100,
          alert_level: finalScore < 50 ? 'red' : finalScore < 65 ? 'orange' : finalScore < 80 ? 'yellow' : 'green',
        };
      })
    );
    
    res.json({ scores });
  } catch (error) {
    console.error('Error calculating scores:', error);
    res.status(500).json({ error: 'Failed to calculate scores' });
  }
});
