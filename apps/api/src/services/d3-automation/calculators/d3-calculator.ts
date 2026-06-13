import { AttestationData } from '../extractors/schemas';

export interface D3Components {
  transparency: number;
  reserveQuality: number;
  reserveEfectivo: number;
  collateralType: number;
  d3Score: number;
}

// Scores de auditores según metodología D3
const AUDITOR_SCORES: Record<string, number> = {
  'deloitte': 100, 'pwc': 100, 'ey': 100, 'kpmg': 100,
  'bdo': 85, 'grant thornton': 85, 'rsm': 85,
  'withum': 70, 'armanino': 70,
};

function getAuditorScore(name: string): number {
  const normalized = name.toLowerCase();
  for (const [key, score] of Object.entries(AUDITOR_SCORES)) {
    if (normalized.includes(key)) return score;
  }
  return 50;
}

function getFreshnessScore(reportDate: string): number {
  const days = Math.floor(
    (Date.now() - new Date(reportDate).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (days <= 30) return 100;
  if (days <= 45) return 80;
  if (days <= 60) return 60;
  if (days <= 90) return 40;
  if (days <= 180) return 20;
  return 5;
}

function getCashScore(composition: AttestationData['composition']): number {
  const cashPct = 
    composition.cash_and_bank_deposits +
    composition.us_treasury_bills +
    composition.reverse_repo_agreements;
  
  if (cashPct >= 95) return 100;
  if (cashPct >= 85) return 90;
  if (cashPct >= 70) return 75;
  if (cashPct >= 50) return 55;
  if (cashPct >= 30) return 35;
  return 15;
}

function getDiversificationScore(custodians?: { name: string }[]): number {
  const count = custodians?.length || 0;
  if (count >= 6) return 100;
  if (count >= 4) return 85;
  if (count === 3) return 70;
  if (count === 2) return 50;
  if (count === 1) return 30;
  return 40;
}

export function calculateD3FromAttestation(
  data: AttestationData,
  config: {
    reportFrequencyScore: number;
    onchainVerifiablePct: number;
    collateralTypeScore: number;
  }
): D3Components {
  // 1. Transparency Score
  const freshnessScore = getFreshnessScore(data.report_date);
  const auditorScore = getAuditorScore(data.auditor_name);
  const detailScore = data.custodians?.length ? 80 : 60;

  const transparency =
    config.reportFrequencyScore * 0.25 +
    freshnessScore * 0.20 +
    auditorScore * 0.20 +
    detailScore * 0.15 +
    config.onchainVerifiablePct * 0.20;

  // 2. Reserve Quality Score
  const cashScore = getCashScore(data.composition);
  const diversificationScore = getDiversificationScore(data.custodians);
  const segregationScore = data.segregation_mentioned ? 100 : 50;
  const custodianRating = 80; // Default

  const reserveQuality =
    cashScore * 0.40 +
    custodianRating * 0.25 +
    diversificationScore * 0.15 +
    segregationScore * 0.20;

  // 3. Reserve Efectivo (fórmula central)
  const reserveEfectivo = reserveQuality * (transparency / 100);

  // 4. D3 Final
  const d3Score = config.collateralTypeScore * 0.35 + reserveEfectivo * 0.65;

  return {
    transparency: Math.round(transparency),
    reserveQuality: Math.round(reserveQuality),
    reserveEfectivo: Math.round(reserveEfectivo * 10) / 10,
    collateralType: config.collateralTypeScore,
    d3Score: Math.round(d3Score * 10) / 10,
  };
}
