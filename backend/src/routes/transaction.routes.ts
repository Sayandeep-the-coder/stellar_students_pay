import { Hono } from 'hono';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { PaymentService } from '../services/payment.service.js';
import { HonoEnv } from '../index.js';

const transactions = new Hono<HonoEnv>();

/**
 * GET /transactions
 * Get paginated transaction history for the authenticated user.
 * Query params: page (default: 1), limit (default: 20)
 */
transactions.get('/', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const page = parseInt(c.req.query('page') || '1');
    const limit = Math.min(parseInt(c.req.query('limit') || '20'), 50);

    const result = await PaymentService.getTransactions(authUser.stellarId, page, limit);
    return c.json(result);
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

export default transactions;
