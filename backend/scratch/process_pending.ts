import 'dotenv/config';
import { RewardVaultCaller } from '../src/contracts/reward-vault.js';
import { Reward } from '../src/models/reward.model.js';
import { User } from '../src/models/user.model.js';
import mongoose from 'mongoose';

async function processPending() {
  await mongoose.connect(process.env.MONGODB_URI!);
  console.log('Connected to DB');

  const pendingReward = await Reward.findOne({ status: 'pending' });
  if (!pendingReward) {
    console.log('No pending rewards');
    return;
  }

  console.log(`Processing reward: ${pendingReward._id} for ${pendingReward.stellarId}`);
  
  // Find the user to get the G-address (stellarPublicKey)
  const user = await User.findById(pendingReward.userId);
  if (!user || !user.stellarPublicKey) {
    console.error('User not found or missing stellarPublicKey');
    return;
  }

  const studentPublicKey = user.stellarPublicKey;
  console.log(`Student G-Address: ${studentPublicKey}`);
  console.log(`Type: ${pendingReward.type}, Amount: ${pendingReward.amountXLM} XLM`);
  
  try {
    let result;
    if (pendingReward.type === 'cashback') {
      result = await RewardVaultCaller.payCashback(studentPublicKey, pendingReward.amountXLM);
    } else if (pendingReward.type === 'signup_bonus') {
      result = await RewardVaultCaller.paySignupBonus(studentPublicKey);
    }

    console.log('Contract Result:', result);
    
    if (result && result.txHash) {
      pendingReward.status = 'paid';
      pendingReward.rewardTxHash = result.txHash;
      await pendingReward.save();

      // Update user total earned
      user.totalEarnedXLM = (user.totalEarnedXLM || 0) + pendingReward.amountXLM;
      await user.save();
      
      console.log('SUCCESS! Updated DB and User Balance');
      console.log('TxHash:', result.txHash);
    }
  } catch (error) {
    console.error('FAILED:', error);
  } finally {
    await mongoose.disconnect();
  }
}

processPending().catch(console.error);
