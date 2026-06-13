import { ethers } from 'ethers';

// ERC20 ABI (minimal for balance and supply)
const ERC20_ABI = [
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

// Provider configuration
const ALCHEMY_URL = (process.env.ALCHEMY_RPC_URL || "") + (process.env.ALCHEMY_API_KEY || "");
const QUICKNODE_URL = process.env.QUICKNODE_RPC_URL;

let primaryProvider: ethers.JsonRpcProvider;
let fallbackProvider: ethers.JsonRpcProvider;

export function initProviders() {
  primaryProvider = new ethers.JsonRpcProvider(ALCHEMY_URL);
  if (QUICKNODE_URL) {
    fallbackProvider = new ethers.JsonRpcProvider(QUICKNODE_URL);
  }
  console.log('✅ Blockchain providers initialized');
}

async function getProvider(): Promise<ethers.JsonRpcProvider> {
  try {
    // Check primary provider health
    await primaryProvider.getBlockNumber();
    return primaryProvider;
  } catch (error) {
    console.warn('⚠️ Primary RPC failed, switching to fallback');
    if (fallbackProvider) {
      return fallbackProvider;
    }
    throw new Error('All RPC providers failed');
  }
}

// Get token info
export async function getTokenInfo(contractAddress: string) {
  const provider = await getProvider();
  const contract = new ethers.Contract(contractAddress, ERC20_ABI, provider);
  
  const [totalSupply, decimals, symbol] = await Promise.all([
    contract.totalSupply(),
    contract.decimals(),
    contract.symbol(),
  ]);
  
  return {
    symbol,
    decimals: Number(decimals),
    totalSupply: ethers.formatUnits(totalSupply, decimals),
    totalSupplyRaw: totalSupply.toString(),
  };
}

// Get current block
export async function getCurrentBlock() {
  const provider = await getProvider();
  return provider.getBlockNumber();
}

// Stablecoin contracts (MVP list)
export const STABLECOIN_CONTRACTS: Record<string, string> = {
  USDC: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  USDT: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
  DAI: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
  FRAX: '0x853d955aCEf822Db058eb8505911ED77F175b99e',
  USDe: '0x4c9EDD5852cd905f086C759E8383e09bff1E68B3',
  TUSD: '0x0000000000085d4780B73119b644AE5ecd22b376',
  USDP: '0x8E870D67F660D95d5be530380D0eC0bd388289E1',
  PYUSD: '0x6c3ea9036406852006290770BEdFcAbA0e23A0e8',
  GUSD: '0x056Fd409E1d7A124BD7017459dFEa2F387b6d5Cd',
};

// Fetch all stablecoin supplies
export async function fetchAllSupplies() {
  const results: Record<string, any> = {};
  
  for (const [symbol, address] of Object.entries(STABLECOIN_CONTRACTS)) {
    try {
      results[symbol] = await getTokenInfo(address);
    } catch (error) {
      console.error(`Failed to fetch ${symbol}:`, error);
      results[symbol] = { error: 'Failed to fetch' };
    }
  }
  
  return results;
}
