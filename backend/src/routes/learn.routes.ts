import { Hono } from 'hono';
import { authMiddleware, AuthContext } from '../middleware/auth.middleware.js';
import { HonoEnv } from '../index.js';

const learn = new Hono<HonoEnv>();

// Learn & Earn module definitions
const MODULES = [
  { id: 'stellar-101', title: 'What is Stellar?', description: 'Learn the basics of Stellar network', rewardXLM: 0.5, questions: [
    { q: 'What consensus mechanism does Stellar use?', options: ['Proof of Work', 'Stellar Consensus Protocol', 'Proof of Stake', 'Delegated PoS'], answer: 1 },
    { q: 'How long does a Stellar transaction take?', options: ['10 minutes', '3-5 seconds', '1 hour', '30 seconds'], answer: 1 },
    { q: 'What is the native asset of Stellar?', options: ['SOL', 'ETH', 'XLM', 'ADA'], answer: 2 },
  ]},
  { id: 'xlm-basics', title: 'Understanding XLM', description: 'Learn about Lumens and how they work', rewardXLM: 0.5, questions: [
    { q: 'What is the minimum balance to activate a Stellar account?', options: ['0.5 XLM', '1 XLM', '0.1 XLM', '10 XLM'], answer: 1 },
    { q: 'Who created Stellar?', options: ['Vitalik Buterin', 'Satoshi Nakamoto', 'Jed McCaleb', 'Charles Hoskinson'], answer: 2 },
    { q: 'What does a Federation Server do?', options: ['Mine blocks', 'Resolve human-readable addresses', 'Store private keys', 'Validate transactions'], answer: 1 },
  ]},
  { id: 'soroban-intro', title: 'Soroban Smart Contracts', description: 'Introduction to Stellar smart contracts', rewardXLM: 1.0, questions: [
    { q: 'What language are Soroban contracts written in?', options: ['Solidity', 'Python', 'Rust', 'JavaScript'], answer: 2 },
    { q: 'What is the VM that Soroban uses?', options: ['EVM', 'WASM', 'JVM', 'CLR'], answer: 1 },
    { q: 'What is the purpose of Soroban RPC?', options: ['Token transfers', 'Contract interaction', 'Mining', 'Staking'], answer: 1 },
  ]},
  { id: 'defi-basics', title: 'DeFi on Stellar', description: 'Decentralized finance fundamentals', rewardXLM: 0.5, questions: [
    { q: 'What does DEX stand for?', options: ['Digital Exchange', 'Decentralized Exchange', 'Direct Exchange', 'Double Exchange'], answer: 1 },
    { q: 'Stellar has a built-in DEX. True or False?', options: ['True', 'False'], answer: 0 },
    { q: 'What are anchors in Stellar?', options: ['Mining pools', 'Bridges between fiat and crypto', 'Validators', 'Smart contracts'], answer: 1 },
  ]},
];

/**
 * GET /learn/modules
 * List all available learn & earn modules.
 */
learn.get('/modules', authMiddleware, async (c) => {
  const modules = MODULES.map(m => ({
    id: m.id,
    title: m.title,
    description: m.description,
    rewardXLM: m.rewardXLM,
    questionCount: m.questions.length,
  }));
  return c.json({ modules });
});

/**
 * GET /learn/modules/:id
 * Get a specific module with quiz questions (answers hidden).
 */
learn.get('/modules/:id', authMiddleware, async (c) => {
  const moduleId = c.req.param('id');
  const module = MODULES.find(m => m.id === moduleId);
  if (!module) return c.json({ error: 'Module not found' }, 404);

  return c.json({
    id: module.id,
    title: module.title,
    description: module.description,
    rewardXLM: module.rewardXLM,
    questions: module.questions.map((q, i) => ({
      index: i,
      question: q.q,
      options: q.options,
    })),
  });
});

/**
 * POST /learn/complete
 * Submit quiz answers and earn XLM if all correct.
 * Body: { moduleId, answers: [0, 1, 2] }
 */
learn.post('/complete', authMiddleware, async (c) => {
  try {
    const authUser = c.get('user') as AuthContext;
    const body = await c.req.json();
    const { moduleId, answers } = body;

    const module = MODULES.find(m => m.id === moduleId);
    if (!module) return c.json({ error: 'Module not found' }, 404);

    if (!answers || answers.length !== module.questions.length) {
      return c.json({ error: `Expected ${module.questions.length} answers` }, 400);
    }

    // Verify answers
    const correctCount = module.questions.filter((q, i) => q.answer === answers[i]).length;
    const allCorrect = correctCount === module.questions.length;

    if (!allCorrect) {
      return c.json({
        success: false,
        correctCount,
        totalQuestions: module.questions.length,
        message: 'Not all answers are correct. Try again!',
      });
    }

    // TODO: Queue contract call to pay reward
    // await contractQueue.add('learn_earn', { ... });

    return c.json({
      success: true,
      correctCount,
      totalQuestions: module.questions.length,
      rewardXLM: module.rewardXLM,
      message: `Congratulations! ${module.rewardXLM} XLM reward is being processed.`,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

export default learn;
