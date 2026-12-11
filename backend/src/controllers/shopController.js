const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/packages', requireAuth, async (req, res) => {
  const result = await pool.query(
    `SELECT sp.id, sp.name, sp.crystals, sp.price_usd,
            (ufp.package_id IS NULL) AS first_time_bonus_available
     FROM shop_packages sp
     LEFT JOIN user_first_purchases ufp
       ON ufp.package_id = sp.id AND ufp.user_id = $1
     ORDER BY sp.crystals ASC`,
    [req.user.id]
  );
  return res.json({ packages: result.rows });
});

router.post('/purchase', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { packageId } = req.body || {};
  const idempotencyKey = req.headers['idempotency-key'];

  if (!idempotencyKey) {
    return res.status(400).json({ error: 'Idempotency-Key header is required' });
  }
  if (!packageId) {
    return res.status(400).json({ error: 'packageId is required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dup = await client.query(
      'SELECT amount FROM currency_transactions WHERE user_id = $1 AND idempotency_key = $2',
      [userId, idempotencyKey]
    );
    if (dup.rowCount > 0) {
      const u = await client.query('SELECT premium_currency FROM users WHERE id = $1', [userId]);
      await client.query('COMMIT');
      return res.json({ success: true, replayed: true, premiumCurrency: u.rows[0].premium_currency });
    }

    const pkgRes = await client.query('SELECT id, crystals FROM shop_packages WHERE id = $1', [packageId]);
    if (pkgRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Package not found' });
    }
    const baseCrystals = pkgRes.rows[0].crystals;

    const firstCheck = await client.query(
      `INSERT INTO user_first_purchases (user_id, package_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, package_id) DO NOTHING
       RETURNING package_id`,
      [userId, packageId]
    );
    const isFirstTime = firstCheck.rowCount > 0;
    const totalCrystals = isFirstTime ? baseCrystals * 2 : baseCrystals;

    const userRes = await client.query(
      `UPDATE users SET premium_currency = premium_currency + $1
       WHERE id = $2
       RETURNING premium_currency`,
      [totalCrystals, userId]
    );

    await client.query(
      `INSERT INTO currency_transactions (user_id, amount, type, reference_id, idempotency_key)
       VALUES ($1, $2, 'purchase', $3, $4)`,
      [userId, totalCrystals, `package:${packageId}`, idempotencyKey]
    );

    await client.query('COMMIT');
    return res.json({
      success: true,
      crystalsAdded: totalCrystals,
      firstTimeBonusApplied: isFirstTime,
      premiumCurrency: userRes.rows[0].premium_currency,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Purchase error:', err);
    return res.status(500).json({ error: 'Purchase failed' });
  } finally {
    client.release();
  }
});

module.exports = router;
