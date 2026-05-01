import { Hono } from 'hono';
import { AuthService } from '../services/auth.service.js';
import { strictRateLimitMiddleware } from '../middleware/ratelimit.middleware.js';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { HonoEnv } from '../index.js';

const auth = new Hono<HonoEnv>();

/**
 * POST /auth/register
 * Create a new student account with Stellar wallet.
 */
auth.post('/register', strictRateLimitMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { name, phone, email, password, walletPassword, college, collegeCode, year, referralCode } = body;

    if (!name || !phone || !email || !password || !walletPassword || !college || !collegeCode) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    if (password.length < 8) {
      return c.json({ error: 'Password must be at least 8 characters' }, 400);
    }

    if (walletPassword.length !== 6 || !/^\d{6}$/.test(walletPassword)) {
      return c.json({ error: 'Wallet password must be a 6-digit PIN' }, 400);
    }

    const result = await AuthService.register({
      name, phone, email, password, walletPassword, college, collegeCode, year, referralCode,
    });

    return c.json(result, 201);
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

/**
 * POST /auth/login
 * Authenticate with phone + password.
 */
auth.post('/login', strictRateLimitMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { phone, password } = body;

    if (!phone || !password) {
      return c.json({ error: 'Phone and password are required' }, 400);
    }

    const result = await AuthService.login({ phone, password });
    return c.json(result);
  } catch (error: any) {
    return c.json({ error: error.message }, 401);
  }
});

/**
 * GET /auth/profile
 * Get the authenticated user's profile.
 */
auth.get('/profile', authMiddleware, async (c) => {
  try {
    const user = c.get('user') as AuthContext;
    const profile = await AuthService.getProfile(user.userId);
    return c.json({ user: profile });
  } catch (error: any) {
    return c.json({ error: error.message }, 404);
  }
});

export default auth;
