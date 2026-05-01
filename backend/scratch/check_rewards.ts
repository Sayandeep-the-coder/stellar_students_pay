import mongoose from 'mongoose';
import { Reward } from '../src/models/reward.model.js';
import 'dotenv/config';

async function checkRewards() {
  await mongoose.connect(process.env.MONGODB_URI!);
  const rewards = await Reward.find().sort({ createdAt: -1 }).limit(10);
  console.log('Last 10 rewards:');
  console.log(JSON.stringify(rewards, null, 2));
  await mongoose.disconnect();
}

checkRewards();
