const crypto = require('crypto');
const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { pullRateLimiter } = require('../middleware/rateLimit');
const { PULL_COST, rollSinglePull } = require('../services/gachaEngine');

const router = express.Router();

async function pickItem(client, bannerId, rarity, isFeatured) {
  let res = await client.query(
    `SELECT i.id, i.name, i.rarity, i.element, bi.featured
     FROM banner_items bi
     JOIN items i ON i.id = bi.item_id
     WHERE bi.banner_id = $1 AND bi.rarity = $2 AND bi.featured = $3`,
    [bannerId, rarity, isFeatured]
  );

  if (res.rowCount === 0) {
    res = await client.query(
      `SELECT i.id, i.name, i.rarity, i.element, bi.featured
       FROM banner_items bi
       JOIN items i ON i.id = bi.item_id
       WHERE bi.banner_id = $1 AND bi.rarity = $2`,
      [bannerId, rarity]
    );
  }

  if (res.rowCount === 0) {
    throw new Error(`No items configured for banner ${bannerId} rarity ${rarity}`);
  }
  const idx = crypto.randomInt(0, res.rowCount);
  return res.rows[idx];
}

router.get('/pity', requireAuth, async (req, res) => {
  const bannerType = req.query.bannerType || 'character';
  const result = await pool.query(
    `SELECT pulls_since_5star, pulls_since_4star, lost_50_50
     FROM pity_counters
     WHERE user_id = $1 AND banner_type = $2`,
    [req.user.id, bannerType]
  );
  const row = result.rows[0];
  return res.json({
    fiveStar: row?.pulls_since_5star ?? 0,
    fourStar: row?.pulls_since_4star ?? 0,
    guaranteed5050: Boolean(row?.lost_50_50),
  });
});

router.get('/history', requireAuth, async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const result = await pool.query(
    `SELECT ph.id, i.name AS item_name, i.rarity, i.element, ph.is_featured,
            ph.pity_at_pull, b.name AS banner_name, ph.created_at
     FROM pull_history ph
     JOIN items i ON i.id = ph.item_id
     JOIN banners b ON b.id = ph.banner_id
     WHERE ph.user_id = $1
     ORDER BY ph.id DESC
     LIMIT $2`,
    [req.user.id, limit]
  );
  return res.json({ history: result.rows });
});

router.post('/pull', requireAuth, pullRateLimiter(100), async (req, res) => {
  const userId = req.user.id;
  const { bannerId, pullType } = req.body || {};
  const idempotencyKey = req.headers['idempotency-key'];

  if (!idempotencyKey || typeof idempotencyKey !== 'string') {
    return res.status(400).json({ error: 'Idempotency-Key header is required' });
  }
  if (!bannerId) {
    return res.status(400).json({ error: 'bannerId is required' });
  }

  const isTenPull = pullType === 'ten';
  const pullCount = isTenPull ? 10 : 1;
  const totalCost = pullCount * PULL_COST;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query(
      `SELECT ph.item_id, i.name, ph.rarity, ph.is_featured, ph.pity_at_pull
       FROM pull_history ph
       JOIN items i ON i.id = ph.item_id
       WHERE ph.user_id = $1 AND ph.idempotency_key = $2
       ORDER BY ph.pull_index ASC`,
      [userId, idempotencyKey]
    );
    if (existing.rowCount > 0) {
      const userRow = await client.query('SELECT premium_currency FROM users WHERE id = $1', [userId]);
      await client.query('COMMIT');
      return res.json({
        success: true,
        replayed: true,
        results: existing.rows,
        premiumCurrency: userRow.rows[0].premium_currency,
      });
    }

    const bannerRes = await client.query(
      'SELECT type FROM banners WHERE id = $1 AND is_active = true AND end_date > NOW()',
      [bannerId]
    );
    if (bannerRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Banner is not active' });
    }
    const bannerType = bannerRes.rows[0].type;

    const userRes = await client.query(
      'SELECT premium_currency FROM users WHERE id = $1 FOR UPDATE',
      [userId]
    );
    if (userRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }
    const currentBalance = userRes.rows[0].premium_currency;
    if (currentBalance < totalCost) {
      await client.query('ROLLBACK');
      return res.status(402).json({
        error: `Insufficient Genesis Crystals (need ${totalCost}, have ${currentBalance})`,
      });
    }

    const newBalance = currentBalance - totalCost;
    await client.query('UPDATE users SET premium_currency = $1 WHERE id = $2', [newBalance, userId]);
    await client.query(
      `INSERT INTO currency_transactions (user_id, amount, type, reference_id, idempotency_key)
       VALUES ($1, $2, 'spend', $3, $4)`,
      [userId, -totalCost, `banner:${bannerId}`, idempotencyKey]
    );

    const pityRes = await client.query(
      `SELECT pulls_since_5star, pulls_since_4star, lost_50_50
       FROM pity_counters
       WHERE user_id = $1 AND banner_type = $2
       FOR UPDATE`,
      [userId, bannerType]
    );

    let state = {
      pity5: pityRes.rows[0]?.pulls_since_5star ?? 0,
      pity4: pityRes.rows[0]?.pulls_since_4star ?? 0,
      lost5050: pityRes.rows[0]?.lost_50_50 ?? false,
    };

    const results = [];
    for (let i = 0; i < pullCount; i++) {
      const outcome = rollSinglePull(state);
      state = {
        pity5: outcome.pity5After,
        pity4: outcome.pity4After,
        lost5050: outcome.lost5050After,
      };
      const item = await pickItem(client, bannerId, outcome.rarity, outcome.isFeatured);
      results.push({
        itemId: item.id,
        name: item.name,
        element: item.element,
        rarity: outcome.rarity,
        isFeatured: outcome.isFeatured,
        pity5After: outcome.pity5After,
      });

      await client.query(
        `INSERT INTO pull_history
           (user_id, banner_id, item_id, rarity, is_featured, pity_at_pull, idempotency_key, pull_index)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [userId, bannerId, item.id, outcome.rarity, outcome.isFeatured, outcome.pity5After, idempotencyKey, i]
      );
    }

    await client.query(
      `INSERT INTO pity_counters (user_id, banner_type, pulls_since_5star, pulls_since_4star, lost_50_50)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, banner_type)
       DO UPDATE SET pulls_since_5star = $3, pulls_since_4star = $4, lost_50_50 = $5`,
      [userId, bannerType, state.pity5, state.pity4, state.lost5050]
    );

    await client.query('COMMIT');
    return res.json({
      success: true,
      results,
      premiumCurrency: newBalance,
      pity: {
        fiveStar: state.pity5,
        fourStar: state.pity4,
        guaranteed5050: state.lost5050,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Pull error:', err);
    return res.status(500).json({ error: 'Pull transaction failed' });
  } finally {
    client.release();
  }
});

module.exports = router;
