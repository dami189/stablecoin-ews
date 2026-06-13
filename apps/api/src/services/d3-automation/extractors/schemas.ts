import { z } from 'zod';

// Schema para attestation de stablecoins fiat-backed
export const AttestationDataSchema = z.object({
  report_date: z.string(),
  auditor_name: z.string(),
  auditor_opinion: z.enum(['unqualified', 'qualified', 'adverse', 'disclaimer', 'unknown']),
  
  total_assets: z.number(),
  total_liabilities: z.number(),
  tokens_outstanding: z.number(),
  
  composition: z.object({
    cash_and_bank_deposits: z.number().min(0).max(100),
    us_treasury_bills: z.number().min(0).max(100),
    reverse_repo_agreements: z.number().min(0).max(100),
    commercial_paper: z.number().min(0).max(100),
    corporate_bonds: z.number().min(0).max(100),
    other: z.number().min(0).max(100),
  }),
  
  custodians: z.array(z.object({
    name: z.string(),
    percentage: z.number().min(0).max(100).optional(),
  })).optional(),
  
  segregation_mentioned: z.boolean(),
  segregation_details: z.string().optional(),
  extraction_confidence: z.number().min(0).max(1),
});

export type AttestationData = z.infer<typeof AttestationDataSchema>;

// Schema para on-chain data (DAI, FRAX)
export const OnChainCollateralSchema = z.object({
  total_supply: z.number().positive(),
  collateral_ratio: z.number().positive(),
  collateral_breakdown: z.array(z.object({
    asset: z.string(),
    amount_usd: z.number(),
    percentage: z.number(),
  })),
  last_updated: z.string(),
});

export type OnChainCollateral = z.infer<typeof OnChainCollateralSchema>;
