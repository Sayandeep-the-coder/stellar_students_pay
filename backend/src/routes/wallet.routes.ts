import { Hono } from 'hono';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { stellarService } from '../services/stellar.service.js';
import { PriceService } from '../services/price.service.js';
import { User } from '../models/user.model.js';
import { HonoEnv } from '../index.js';

const wallet = new Hono<HonoEnv>();

/**
 * GET /wallet/balance
 * Returns XLM balance + INR equivalent.
 */
wallet.get('/balance', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const user = await User.findById(authUser.userId);
    if (!user) return c.json({ error: 'User not found' }, 404);

    const balanceXLM = await stellarService.getBalance(user.stellarPublicKey);
    const { inr: balanceINR, price: xlmPriceINR } = await PriceService.xlmToInr(parseFloat(balanceXLM));

    const rewardLevel = user.totalEarnedXLM < 10 ? 1 : 
                        user.totalEarnedXLM < 50 ? 2 : 
                        user.totalEarnedXLM < 200 ? 3 : 
                        user.totalEarnedXLM < 500 ? 4 : 5;

    return c.json({
      balanceXLM: parseFloat(balanceXLM),
      balanceINR,
      xlmPriceINR,
      publicKey: user.stellarPublicKey,
      stellarId: user.stellarId,
      totalEarnedXLM: user.totalEarnedXLM || 0,
      rewardLevel,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

/**
 * GET /wallet/address
 * Returns the user's public key and Stellar ID.
 */
wallet.get('/address', authMiddleware, async (c) => {
  const authUser = c.get('user') as AuthContext;
  const user = await User.findById(authUser.userId);
  if (!user) return c.json({ error: 'User not found' }, 404);

  return c.json({
    stellarId: user.stellarId,
    publicKey: user.stellarPublicKey,
    college: user.college,
    name: user.name,
  });
});

/**
 * POST /wallet/activate
 * Manually trigger account funding (Friendbot fallback).
 */
wallet.post('/activate', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const user = await User.findById(authUser.userId);
    if (!user) return c.json({ error: 'User not found' }, 404);

    // Only allow if account doesn't exist or is empty
    const balance = await stellarService.getBalance(user.stellarPublicKey);
    if (parseFloat(balance) > 0) {
      return c.json({ error: 'Account already active' }, 400);
    }

    await stellarService.fundWithFriendbot(user.stellarPublicKey);
    return c.json({ message: 'Account activated successfully' });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

/**
 * GET /wallet/price
 * Returns current XLM price in INR.
 */
wallet.get('/price', async (c) => {
  try {
    const xlmPriceINR = await PriceService.getXlmPriceINR();
    return c.json({ xlmPriceINR });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

export default wallet;
