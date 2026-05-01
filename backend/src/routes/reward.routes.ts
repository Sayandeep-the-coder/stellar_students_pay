import { Hono } from 'hono';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { RewardService } from '../services/reward.service.js';
import { HonoEnv } from '../index.js';

const rewards = new Hono<HonoEnv>();

/**
 * GET /rewards
 * Get reward history for the authenticated user.
 */
rewards.get('/', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const page = parseInt(c.req.query('page') || '1');
    const limit = Math.min(parseInt(c.req.query('limit') || '20'), 50);

    const result = await RewardService.getRewards(authUser.stellarId, page, limit);
    return c.json(result);
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

/**
 * GET /rewards/summary
 * Get reward summary (total by type).
 */
rewards.get('/summary', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const summary = await RewardService.getRewardSummary(authUser.stellarId);
    return c.json(summary);
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

/**
 * GET /rewards/leaderboard
 * Get campus leaderboard. Optional query: college
 */
rewards.get('/leaderboard', async (c) => {
  try {
    const college = c.req.query('college');
    const limit = Math.min(parseInt(c.req.query('limit') || '20'), 50);
    const leaderboard = await RewardService.getLeaderboard(college, limit);
    return c.json({ leaderboard });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

export default rewards;
