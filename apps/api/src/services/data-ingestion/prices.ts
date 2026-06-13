import axios from 'axios';

const COINGECKO_API = 'https://api.coingecko.com/api/v3';

// CoinGecko IDs for our stablecoins
const COINGECKO_IDS: Record<string, string> = {
  USDC: 'usd-coin',
  USDT: 'tether',
  DAI: 'dai',
  FRAX: 'frax',
  USDe: 'ethena-usde',
  cUSD: 'celo-dollar',
  TUSD: 'true-usd',
  USDP: 'paxos-standard',
  PYUSD: 'paypal-usd',
  GUSD: 'gemini-dollar',
};

export interface PriceData {
  symbol: string;
  price_usd: number;
  market_cap: number;
  volume_24h: number;
  price_change_24h: number;
  last_updated: string;
}

// Fetch price for single stablecoin
export async function fetchPrice(symbol: string): Promise<PriceData | null> {
  const coingeckoId = COINGECKO_IDS[symbol];
  if (!coingeckoId) {
    console.warn(`No CoinGecko ID for ${symbol}`);
    return null;
  }

  try {
    const response = await axios.get(`${COINGECKO_API}/simple/price`, {
      params: {
        ids: coingeckoId,
        vs_currencies: 'usd',
        include_market_cap: true,
        include_24hr_vol: true,
        include_24hr_change: true,
        include_last_updated_at: true,
      },
    });

    const data = response.data[coingeckoId];
    return {
      symbol,
      price_usd: data.usd,
      market_cap: data.usd_market_cap,
      volume_24h: data.usd_24h_vol,
      price_change_24h: data.usd_24h_change,
      last_updated: new Date(data.last_updated_at * 1000).toISOString(),
    };
  } catch (error) {
    console.error(`Failed to fetch price for ${symbol}:`, error);
    return null;
  }
}

// Fetch all prices in batch
export async function fetchAllPrices(): Promise<Record<string, PriceData>> {
  const ids = Object.values(COINGECKO_IDS).join(',');
  
  try {
    const response = await axios.get(`${COINGECKO_API}/simple/price`, {
      params: {
        ids,
        vs_currencies: 'usd',
        include_market_cap: true,
        include_24hr_vol: true,
        include_24hr_change: true,
        include_last_updated_at: true,
      },
    });

    const results: Record<string, PriceData> = {};
    
    for (const [symbol, coingeckoId] of Object.entries(COINGECKO_IDS)) {
      const data = response.data[coingeckoId];
      if (data) {
        results[symbol] = {
          symbol,
          price_usd: data.usd,
          market_cap: data.usd_market_cap,
          volume_24h: data.usd_24h_vol,
          price_change_24h: data.usd_24h_change,
          last_updated: new Date(data.last_updated_at * 1000).toISOString(),
        };
      }
    }
    
    return results;
  } catch (error) {
    console.error('Failed to fetch prices:', error);
    return {};
  }
}

// Calculate peg deviation
export function calculatePegDeviation(price: number, peg: number = 1.0): number {
  return Math.abs(price - peg) / peg * 100; // Returns percentage
}
