require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectRedis } = require('./config/redis');

const authRoutes = require('./controllers/authController');
const bannerRoutes = require('./controllers/bannerController');
const gachaRoutes = require('./controllers/gachaController');
const shopRoutes = require('./controllers/shopController');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/banner', bannerRoutes);
app.use('/api/gacha', gachaRoutes);
app.use('/api/shop', shopRoutes);

const PORT = Number(process.env.PORT) || 3000;

connectRedis()
  .catch((err) => console.warn('Redis unavailable, continuing without rate-limit cache:', err.message))
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`Gacha API listening on port ${PORT}`);
    });
  });
