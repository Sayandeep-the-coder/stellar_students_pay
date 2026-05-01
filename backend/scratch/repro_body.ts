import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

app.post('/test', async (c, next) => {
  console.log('Middleware parsing body...');
  const body1 = await c.req.json();
  console.log('Body 1:', body1);
  await next();
}, async (c) => {
  console.log('Handler parsing body...');
  try {
    const body2 = await c.req.json();
    console.log('Body 2:', body2);
    return c.json({ success: true });
  } catch (err: any) {
    console.error('Error in handler:', err.message);
    return c.json({ error: err.message }, 400);
  }
});

serve({ fetch: app.fetch, port: 3005 }, (info) => {
  console.log(`Repro server listening on http://localhost:${info.port}`);
});
