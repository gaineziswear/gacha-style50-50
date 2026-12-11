const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

router.get('/current', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.id, b.name, b.type, b.start_date, b.end_date,
              i.id AS featured_5star_id, i.name AS featured_character_name, i.element
       FROM banners b
       LEFT JOIN items i ON i.id = b.featured_5star_id
       WHERE b.is_active = true AND b.end_date > NOW()
       ORDER BY b.start_date DESC
       LIMIT 1`
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'No active banner' });
    }
    return res.json({ banner: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to load banner' });
  }
});

module.exports = router;
