import { Context, Next } from 'hono';

const requestCounts = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 30;  // per window

/**
 * Simple in-memory rate limiter per IP.
 * For production, use Redis-based rate limiting.
 */
export async function rateLimitMiddleware(c: Context, next: Next) {
  const ip = c.req.header('x-forwarded-for') || c.req.header('x-real-ip') || 'unknown';
  const now = Date.now();

  const entry = requestCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    requestCounts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    await next();
    return;
  }

  if (entry.count >= MAX_REQUESTS) {
    return c.json({ error: 'Too many requests. Please slow down.' }, 429);
  }

  entry.count++;
  await next();
}

// Stricter rate limit for sensitive endpoints (auth, payments)
export async function strictRateLimitMiddleware(c: Context, next: Next) {
  const ip = c.req.header('x-forwarded-for') || 'unknown';
  const key = `strict:${ip}`;
  const now = Date.now();

  const entry = requestCounts.get(key);

  if (!entry || now > entry.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    await next();
    return;
  }

  if (entry.count >= 10) {
    return c.json({ error: 'Rate limit exceeded for this action.' }, 429);
  }

  entry.count++;
  await next();
}
