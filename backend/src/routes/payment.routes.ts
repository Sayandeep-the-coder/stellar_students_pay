import { Hono } from 'hono';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { walletAuthMiddleware } from '../middleware/walletAuth.middleware.js';
import { PaymentService } from '../services/payment.service.js';
import { IUser } from '../models/user.model.js';
import { HonoEnv } from '../index.js';

const payment = new Hono<HonoEnv>();

/**
 * POST /pay
 * Send payment to a Stellar ID.
 *
 * Body: { receiverStellarId, amountINR, walletPassword, memo? }
 *
 * Auth: JWT (Bearer token) + Wallet password (bcrypt verified).
 */
payment.post('/', authMiddleware, walletAuthMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { receiverStellarId, amountINR, walletPassword, memo } = body;

    if (!receiverStellarId || !amountINR) {
      return c.json({ error: 'Receiver Stellar ID and amount are required' }, 400);
    }

    if (amountINR <= 0) {
      return c.json({ error: 'Amount must be positive' }, 400);
    }

    const sender = c.get('walletUser') as IUser;

    if (sender.stellarId === receiverStellarId) {
      return c.json({ error: 'Cannot send payment to yourself' }, 400);
    }

    const result = await PaymentService.payByStellarId(
      sender,
      walletPassword,
      receiverStellarId,
      amountINR,
      memo
    );

    return c.json(result);
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

/**
 * POST /pay/qr
 * QR Code payment (same as /pay but type differs for analytics).
 */
payment.post('/qr', authMiddleware, walletAuthMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { merchantStellarId, amountINR, walletPassword, memo } = body;

    if (!merchantStellarId || !amountINR) {
      return c.json({ error: 'Merchant Stellar ID and amount are required' }, 400);
    }

    const sender = c.get('walletUser') as IUser;

    const result = await PaymentService.payByStellarId(
      sender,
      walletPassword,
      merchantStellarId,
      amountINR,
      memo || 'QR Payment'
    );

    return c.json(result);
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

export default payment;
