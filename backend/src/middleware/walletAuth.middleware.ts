import { Context, Next } from 'hono';
import bcrypt from 'bcrypt';
import { User } from '../models/user.model.js';
import { AuthContext } from './auth.middleware.js';
import { HonoEnv } from '../index.js';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 30;

/**
 * Wallet password verification middleware.
 * Must be used AFTER authMiddleware.
 * Reads walletPassword from request body, verifies via bcrypt,
 * handles lockout after 5 failed attempts.
 */
export async function walletAuthMiddleware(c: Context<HonoEnv>, next: Next) {
  const authUser = c.get('user') as AuthContext;
  const body = await c.req.json();
  const { walletPassword } = body;

  if (!walletPassword) {
    return c.json({ error: 'Wallet password is required' }, 400);
  }

  const user = await User.findById(authUser.userId);
  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  // Check lockout
  if (user.walletLockedUntil && user.walletLockedUntil > new Date()) {
    const minutesLeft = Math.ceil(
      (user.walletLockedUntil.getTime() - Date.now()) / 60000
    );
    return c.json(
      { error: `Wallet locked. Try again in ${minutesLeft} minutes.` },
      423
    );
  }

  // Verify wallet password
  const isValid = await bcrypt.compare(walletPassword, user.walletPasswordHash);

  if (!isValid) {
    user.failedWalletAttempts += 1;

    if (user.failedWalletAttempts >= MAX_ATTEMPTS) {
      user.walletLockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60000);
      user.failedWalletAttempts = 0;
      await user.save();
      return c.json(
        { error: `Wallet locked for ${LOCKOUT_MINUTES} minutes after ${MAX_ATTEMPTS} failed attempts.` },
        423
      );
    }

    await user.save();
    const attemptsLeft = MAX_ATTEMPTS - user.failedWalletAttempts;
    return c.json(
      { error: `Invalid wallet password. ${attemptsLeft} attempts remaining.` },
      401
    );
  }

  // Reset failed attempts on success
  if (user.failedWalletAttempts > 0) {
    user.failedWalletAttempts = 0;
    user.walletLockedUntil = null;
    await user.save();
  }

  // Attach the full user doc for payment service
  c.set('walletUser', user);
  await next();
}
