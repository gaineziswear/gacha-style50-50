const { redisClient } = require('../config/redis');

function pullRateLimiter(maxPullsPerMinute = 100) {
  return async (req, res, next) => {
    try {
      if (!redisClient.isOpen) return next();
      const pullCount = req.body?.pullType === 'ten' ? 10 : 1;
      const key = `rl:pull:${req.user.id}`;
      const current = await redisClient.incrBy(key, pullCount);
      if (current === pullCount) {
        await redisClient.expire(key, 60);
      }
      if (current > maxPullsPerMinute) {
        return res.status(429).json({
          error: 'Rate limit exceeded: max 100 pulls per minute',
        });
      }
      return next();
    } catch (err) {
      console.error('Rate limiter warning:', err.message);
      return next();
    }
  };
}

module.exports = { pullRateLimiter };
