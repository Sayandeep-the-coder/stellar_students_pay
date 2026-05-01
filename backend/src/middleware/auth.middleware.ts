import { Context, Next } from 'hono';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models/user.model.js';
import { HonoEnv } from '../index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export interface AuthContext {
  userId: string;
  stellarId: string;
  phone: string;
  role: string;
}

/**
 * JWT authentication middleware.
 * Verifies Bearer token and attaches user context.
 */
export async function authMiddleware(c: Context<HonoEnv>, next: Next) {
  const header = c.req.header('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return c.json({ error: 'Missing or invalid authorization header' }, 401);
  }

  const token = header.replace('Bearer ', '');

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthContext;
    c.set('user', decoded);
    await next();
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }
}

/**
 * Generate a JWT token for a user.
 */
export function generateToken(user: IUser): string {
  const payload: AuthContext = {
    userId: user._id!.toString(),
    stellarId: user.stellarId,
    phone: user.phone,
    role: user.role,
  };
  return jwt.sign(payload, JWT_SECRET, { 
    expiresIn: process.env.JWT_EXPIRY || '7d'
  } as any);
}
