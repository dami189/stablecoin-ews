import { Router } from 'express';
import { pool } from '../db/connection';

export const adminRouter = Router();

// GET /api/admin/collateral - Ver toda la config
adminRouter.get('/collateral', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM collateral_config ORDER BY symbol'
    );
    res.json({ configs: result.rows });
  } catch (error) {
    console.error('Error fetching config:', error);
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

// PUT /api/admin/collateral/:symbol - Actualizar config
adminRouter.put('/collateral/:symbol', async (req, res) => {
  const { symbol } = req.params;
  const { 
    collateral_type, 
    transparency_score, 
    reserve_quality_score, 
    backing_description,
    attestation_url,
    last_attestation_date,
    auditor,
    updated_by 
  } = req.body;
  
  try {
    const result = await pool.query(`
      UPDATE collateral_config SET
        collateral_type = COALESCE($1, collateral_type),
        transparency_score = COALESCE($2, transparency_score),
        reserve_quality_score = COALESCE($3, reserve_quality_score),
        backing_description = COALESCE($4, backing_description),
        attestation_url = COALESCE($5, attestation_url),
        last_attestation_date = COALESCE($6, last_attestation_date),
        auditor = COALESCE($7, auditor),
        updated_at = NOW(),
        updated_by = COALESCE($8, 'api')
      WHERE UPPER(symbol) = UPPER($9)
      RETURNING *
    `, [collateral_type, transparency_score, reserve_quality_score, backing_description, attestation_url, last_attestation_date, auditor, updated_by, symbol]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Symbol not found' });
    }
    
    res.json({ updated: result.rows[0] });
  } catch (error) {
    console.error('Error updating config:', error);
    res.status(500).json({ error: 'Failed to update config' });
  }
});
