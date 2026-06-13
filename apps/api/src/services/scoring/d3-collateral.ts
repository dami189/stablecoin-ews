import { pool } from '../../db/connection';

interface D3Result {
  score: number;
  source: 'automatic' | 'manual';
  components: {
    collateral_type_score: number;
    backing_transparency_score: number;
    reserve_stability_score: number;
  };
  validation?: {
    status: string;
    discrepancyPct: number;
    alerts: string[];
  };
  raw: {
    stablecoin_type: string;
    collateral_type: string;
    transparency_level: string;
    backing_description: string;
    attestation_url: string | null;
    auditor: string | null;
    last_updated: string;
  };
}

function collateralTypeToScore(type: string): number {
  const scores: Record<string, number> = {
    fiat_cash: 100,
    fiat_cash_equivalents: 95,
    fiat_mixed: 75,
    crypto_overcollateralized: 85,
    delta_neutral: 70,
    hybrid_algorithmic: 55,
    algorithmic: 20,
  };
  return scores[type] || 50;
}

function getTransparencyLevel(score: number): string {
  if (score >= 95) return 'excellent';
  if (score >= 85) return 'good';
  if (score >= 70) return 'moderate';
  if (score >= 50) return 'limited';
  return 'poor';
}

export async function calculateD3(symbol: string): Promise<D3Result | null> {
  const client = await pool.connect();
  
  try {
    const scResult = await client.query(
      'SELECT id, type FROM stablecoins WHERE UPPER(symbol) = UPPER($1)',
      [symbol]
    );
    
    if (scResult.rows.length === 0) return null;
    
    const stablecoinType = scResult.rows[0].type;
    
    const configResult = await client.query(
      'SELECT * FROM collateral_config WHERE UPPER(symbol) = UPPER($1)',
      [symbol]
    );
    
    if (configResult.rows.length === 0) {
      return {
        score: 50,
        source: 'manual',
        components: {
          collateral_type_score: 50,
          backing_transparency_score: 50,
          reserve_stability_score: 50,
        },
        raw: {
          stablecoin_type: stablecoinType,
          collateral_type: 'unknown',
          transparency_level: 'unknown',
          backing_description: 'No data configured',
          attestation_url: null,
          auditor: null,
          last_updated: 'never',
        }
      };
    }
    
    const config = configResult.rows[0];
    
    // Usar scores automáticos si están disponibles y validados
    const useAutomatic = 
      config.extraction_status === 'success' &&
      config.validation_status === 'valid' &&
      config.auto_d3_score !== null;

    if (useAutomatic) {
      return {
        score: parseFloat(config.auto_d3_score),
        source: 'automatic',
        components: {
          collateral_type_score: collateralTypeToScore(config.collateral_type),
          backing_transparency_score: config.auto_transparency_score,
          reserve_stability_score: config.auto_reserve_quality_score,
        },
        validation: {
          status: config.validation_status,
          discrepancyPct: parseFloat(config.supply_discrepancy_pct) || 0,
          alerts: config.human_review_reason?.split('; ') || [],
        },
        raw: {
          stablecoin_type: stablecoinType,
          collateral_type: config.collateral_type,
          transparency_level: getTransparencyLevel(config.auto_transparency_score),
          backing_description: config.backing_description,
          attestation_url: config.last_attestation_url || config.attestation_url,
          auditor: config.auditor,
          last_updated: config.last_extraction_at?.toISOString() || config.updated_at?.toISOString() || 'unknown',
        }
      };
    }

    // Fallback a scores manuales
    const collateralTypeScore = collateralTypeToScore(config.collateral_type);
    const transparencyScore = config.transparency_score;
    const reserveQualityScore = config.reserve_quality_score;
    
    const finalScore = (collateralTypeScore * 0.40) + (transparencyScore * 0.30) + (reserveQualityScore * 0.30);
    
    return {
      score: Math.round(finalScore * 100) / 100,
      source: 'manual',
      components: {
        collateral_type_score: collateralTypeScore,
        backing_transparency_score: transparencyScore,
        reserve_stability_score: reserveQualityScore,
      },
      raw: {
        stablecoin_type: stablecoinType,
        collateral_type: config.collateral_type,
        transparency_level: getTransparencyLevel(transparencyScore),
        backing_description: config.backing_description,
        attestation_url: config.attestation_url,
        auditor: config.auditor,
        last_updated: config.updated_at?.toISOString() || 'unknown',
      }
    };
  } finally {
    client.release();
  }
}
