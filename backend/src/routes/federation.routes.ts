import { Hono } from 'hono';
import { StellarIdService } from '../services/stellarId.service.js';

const federation = new Hono();

/**
 * GET /federation
 * Public Stellar Federation Protocol endpoint (NO AUTH).
 *
 * Params:
 *   q    — The Stellar address to resolve (e.g., sayandeep@kgec.stellar)
 *   type — Must be "name"
 *
 * Response follows Stellar Federation Protocol:
 * {
 *   stellar_address: "sayandeep@kgec.stellar",
 *   account_id: "GABC...XYZ",
 *   memo_type: "text",
 *   memo: "Sayandeep · KGEC"
 * }
 */
federation.get('/', async (c) => {
  const q = c.req.query('q');
  const type = c.req.query('type');

  if (!q) {
    return c.json({ error: 'Missing query parameter "q"' }, 400);
  }

  if (type && type !== 'name') {
    return c.json({ error: 'Unsupported type. Only "name" is supported.' }, 400);
  }

  const result = await StellarIdService.resolve(q);

  if (!result) {
    return c.json({ error: 'Stellar ID not found' }, 404);
  }

  return c.json(result);
});

export default federation;
