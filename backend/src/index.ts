import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';

// Routes
import authRoutes from './routes/auth.routes.js';
import federationRoutes from './routes/federation.routes.js';
import walletRoutes from './routes/wallet.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import transactionRoutes from './routes/transaction.routes.js';
import rewardRoutes from './routes/reward.routes.js';
import learnRoutes from './routes/learn.routes.js';

// Services
import { NotifyService } from './services/notify.service.js';
import { StellarIdService } from './services/stellarId.service.js';
import { startContractWorker } from './workers/contract.worker.js';
import { AuthContext } from './middleware/auth.middleware.js';
import { IUser } from './models/user.model.js';

// Rate limiting
import { rateLimitMiddleware } from './middleware/ratelimit.middleware.js';

const PORT = parseInt(process.env.PORT || '3001');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/stellar_student_pay';

// ═══════════════════════════════════════════
// Hono App Setup
// ═══════════════════════════════════════════

export type HonoEnv = {
  Variables: {
    user: AuthContext;
    walletUser: IUser;
  }
};

const app = new Hono<HonoEnv>();

// Global middleware
app.use('*', logger());
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:8080'],
  credentials: true,
}));
app.use('*', rateLimitMiddleware);

// Health check
app.get('/', (c) => {
  return c.json({
    name: 'Stellar Student Pay API',
    version: '1.0.0',
    status: 'running',
    network: process.env.STELLAR_NETWORK || 'TESTNET',
  });
});

// ═══════════════════════════════════════════
// Mount Routes
// ═══════════════════════════════════════════

app.route('/auth', authRoutes);
app.route('/federation', federationRoutes);
app.route('/wallet', walletRoutes);
app.route('/pay', paymentRoutes);
app.route('/transactions', transactionRoutes);
app.route('/rewards', rewardRoutes);
app.route('/learn', learnRoutes);

// stellar.toml (Stellar Federation Protocol requirement)
app.get('/.well-known/stellar.toml', (c) => {
  const domain = process.env.FEDERATION_DOMAIN || 'stellarstudenypay.com';
  c.header('Access-Control-Allow-Origin', '*');
  c.header('Content-Type', 'text/plain');
  return c.text(`
FEDERATION_SERVER="https://${domain}/federation"
AUTH_SERVER="https://${domain}/auth"
NETWORK_PASSPHRASE="${process.env.NETWORK_PASSPHRASE || 'Test SDF Network ; September 2015'}"

[DOCUMENTATION]
ORG_NAME="Stellar Student Pay"
ORG_DESCRIPTION="Campus payments on Stellar blockchain"
`.trim());
});

// 404 handler
app.notFound((c) => {
  return c.json({ error: 'Route not found' }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error('[API Error]', err);
  return c.json({ error: 'Internal server error' }, 500);
});

// ═══════════════════════════════════════════
// Start Server
// ═══════════════════════════════════════════

async function main() {
  // Connect to MongoDB
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('[DB] Connected to MongoDB');
  } catch (error) {
    console.error('[DB] MongoDB connection failed:', error);
    console.warn('[DB] Running without database — some features will not work');
  }

  // Load federation cache from MongoDB
  try {
    await StellarIdService.loadFederationCache();
  } catch {
    console.warn('[Federation] Cache load skipped (no DB)');
  }

  // Start Hono server and get the node http.Server instance
  const httpServer = serve({
    fetch: app.fetch,
    port: PORT,
  }, (info) => {
    console.log(`[Server] Listening on http://localhost:${info.port}`);
  });

  // Attach Socket.io to the same server
  const io = new SocketServer(httpServer as any, {
    cors: {
      origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:8080'],
      credentials: true,
    },
  });
  NotifyService.init(io);

  // Start contract worker (if Redis available)
  try {
    startContractWorker();
  } catch {
    console.warn('[Worker] Contract worker skipped (Redis not available)');
  }

  // Start listening
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║        Stellar Student Pay API                ║
  ║        http://localhost:${PORT}                   ║
  ║        Network: ${(process.env.STELLAR_NETWORK || 'TESTNET').padEnd(28)}║
  ║        WebSocket: Socket.io attached          ║
  ╚═══════════════════════════════════════════════╝
  `);
}

// Run initialization
main().catch(console.error);
