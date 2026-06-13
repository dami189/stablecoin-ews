import { fetchAllPrices, calculatePegDeviation } from '../services/data-ingestion/prices';
import { savePriceData } from '../services/data-ingestion/price-repository';

const SYNC_INTERVAL = 5 * 60 * 1000;

export async function syncPrices() {
  console.log('🔄 Fetching prices...');
  
  try {
    const prices = await fetchAllPrices();
    
    const records = Object.values(prices).map(p => ({
      symbol: p.symbol,
      price_usd: p.price_usd,
      volume_24h: p.volume_24h,
      market_cap: p.market_cap,
      peg_deviation: calculatePegDeviation(p.price_usd),
    }));
    
    console.log('📊 Current prices:');
    records.forEach(r => {
      const deviation = r.peg_deviation.toFixed(4);
      const status = r.peg_deviation < 0.5 ? '✅' : r.peg_deviation < 1 ? '⚠️' : '🔴';
      console.log('   ' + status + ' ' + r.symbol + ': $' + r.price_usd.toFixed(4) + ' (' + deviation + '% off peg)');
    });
    
    await savePriceData(records);
    
    return records;
  } catch (error) {
    console.error('❌ Price sync failed:', error);
    throw error;
  }
}

export function startPriceSync() {
  console.log('⏰ Starting price sync job (every 5 min)');
  syncPrices();
  setInterval(syncPrices, SYNC_INTERVAL);
}
