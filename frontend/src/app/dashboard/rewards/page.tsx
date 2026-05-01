'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Award, 
  Flame, 
  Star, 
  TrendingUp,
  Gift,
  Zap,
  CheckCircle2,
  Trophy,
  Copy
} from 'lucide-react';
import { toast } from 'sonner';
import { GlassCard } from '@/components/shared/GlassCard';
import { XlmAmountDisplay } from '@/components/shared/XlmAmountDisplay';
import { useQuery } from '@tanstack/react-query';
import { rewardsApi } from '@/lib/api/rewards.api';
import { useAuthStore } from '@/lib/stores/auth.store';
import { cn } from '@/lib/utils';

export default function RewardsPage() {
  const { user } = useAuthStore();
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['rewards-summary', user?.stellarId],
    queryFn: async () => {
      const res = await rewardsApi.getSummary();
      return res.data;
    },
    enabled: !!user?.stellarId
  });

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ['rewards-history', user?.stellarId],
    queryFn: async () => {
      const res = await rewardsApi.getHistory();
      return res.data;
    },
    enabled: !!user?.stellarId
  });

  return (
    <div className="space-y-6 md:space-y-10 pb-12">
      {/* Header with Streak */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl md:text-3xl font-bold flex items-center gap-3">
             <Award className="text-gold w-8 h-8" /> Reward Center
          </h2>
          <p className="text-white/40 font-medium mt-1">Earn XLM for every campus interaction</p>
        </div>
        
        <GlassCard className="py-3 px-6 border-gold/30 bg-gold/5 flex items-center gap-3">
           <div className="relative">
              <Flame className="w-6 h-6 text-gold fill-gold" />
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 bg-gold/40 blur-lg rounded-full" 
              />
           </div>
           <div>
              <p className="text-[10px] uppercase tracking-widest text-gold font-black">Current Streak</p>
              <p className="text-xl font-black text-white">{summary?.streak || 0} Days</p>
           </div>
        </GlassCard>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
         <RewardStat 
           icon={Trophy} 
           label="Total Rewards" 
           value={`${summary?.totalEarnedXLM?.toFixed(2) || '0.00'} XLM`} 
           subValue={`≈ ₹${summary?.totalEarnedINR?.toFixed(2) || '0'}`}
           color="gold"
         />
         <RewardStat 
           icon={Zap} 
           label="Bonus Multiplier" 
           value={summary?.bonusMultiplier || '1.0x'} 
           subValue={summary?.streak > 0 ? "Streak bonus active!" : "Start a streak!"}
           color="violet"
         />
         <RewardStat 
           icon={Star} 
           label="Total Events" 
           value={summary?.milestonesCount || '0'} 
           subValue="Reward milestones"
           color="success"
         />
      </div>

      {/* Referral Code Section */}
      <GlassCard className="p-8 border-violet/30 bg-violet/5 relative overflow-hidden group">
         <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
            <Gift className="w-32 h-32" />
         </div>
         <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
            <div className="text-center md:text-left">
               <h3 className="text-2xl font-black text-white mb-2">Refer Your Friends</h3>
               <p className="text-white/40 font-medium max-w-md">
                  Invite your friends to Stellar Student Pay. When they make their first payment, you earn <span className="text-violet font-bold">10 XLM</span>!
               </p>
            </div>
            <div className="flex flex-col items-center gap-4">
               <div className="bg-black/20 border border-white/10 rounded-2xl p-4 md:p-6 flex items-center gap-6 min-w-[280px] justify-between group-hover:border-violet/50 transition-colors">
                  <div>
                     <p className="text-[10px] uppercase tracking-widest text-white/40 font-black mb-1">Your Referral Code</p>
                     <p className="text-2xl font-mono font-black text-violet tracking-wider">
                        {user?.referralCode || 'SIGNUP123'}
                     </p>
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(user?.referralCode || '');
                      toast.success('Referral code copied!');
                    }}
                    className="w-12 h-12 rounded-xl bg-violet/10 text-violet flex items-center justify-center hover:bg-violet hover:text-white transition-all active:scale-95"
                  >
                     <Copy className="w-5 h-5" />
                  </button>
               </div>
               <p className="text-[10px] uppercase tracking-widest text-white/20 font-black">Unlimited referrals available</p>
            </div>
         </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
         {/* How it Works */}
         <div className="space-y-6">
            <h3 className="text-xl font-bold flex items-center gap-3 px-2">
               <TrendingUp className="text-gold w-6 h-6" /> Earning Rules
            </h3>
            <div className="grid gap-4">
               <EarningRule 
                 icon={Gift} 
                 title="2% Cashback" 
                 desc="Earn 2% XLM cashback on every campus payment instantly." 
                 reward="2%"
               />
               <EarningRule 
                 icon={CheckCircle2} 
                 title="Daily Streak" 
                 desc="Complete a transaction daily to build your streak and earn bonuses." 
                 reward="Up to 10 XLM"
               />
               <EarningRule 
                 icon={Award} 
                 title="Refer & Earn" 
                 desc="Invite friends to Stellar Student Pay and earn when they make their first payment." 
                 reward="10 XLM"
               />
            </div>
         </div>

         {/* Reward History */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold flex items-center gap-3 px-2">
               <Star className="text-gold w-6 h-6" /> Recent Earnings
            </h3>
            <GlassCard className="p-0 overflow-hidden divide-y divide-white/5 max-h-[500px] overflow-y-auto scrollbar-hide">
               {historyLoading ? (
                  <div className="p-12 text-center text-white/20 italic">Loading your rewards...</div>
               ) : history?.rewards?.length > 0 ? (
                  history.rewards.map((reward: any, i: number) => (
                     <div key={i} className="flex items-center justify-between p-6 hover:bg-white/5 transition-colors group">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 rounded-xl bg-gold/10 border border-gold/10 flex items-center justify-center text-gold">
                              <Star className="w-6 h-6" />
                           </div>
                           <div>
                              <p className="font-bold text-white group-hover:text-gold transition-colors capitalize">
                                 {(reward.type || 'reward').replace('_', ' ')}
                              </p>
                              <p className="text-[10px] uppercase tracking-widest text-white/40 font-black mt-1">
                                 {new Date(reward.createdAt).toLocaleDateString()}
                              </p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className="text-lg font-black text-success">+{reward.amountXLM.toFixed(2)} XLM</p>
                           <p className={cn(
                              "text-[10px] uppercase tracking-widest font-black",
                              reward.status === 'paid' ? "text-success" : "text-gold"
                           )}>
                              {reward.status === 'paid' ? 'CONFIRMED' : 'PENDING'}
                           </p>
                        </div>
                     </div>
                  ))
               ) : (
                  <div className="p-12 text-center text-white/20 italic">No rewards yet. Start paying to earn!</div>
               )}
            </GlassCard>
          </div>
      </div>
    </div>
  );
}

function RewardStat({ icon: Icon, label, value, subValue, color }: any) {
  const colorMap: any = {
    gold: 'text-gold bg-gold/10 border-gold/20',
    violet: 'text-violet bg-violet/10 border-violet/20',
    success: 'text-success bg-success/10 border-success/20'
  };

  return (
    <GlassCard className={cn("p-8 relative overflow-hidden group border-none", colorMap[color])}>
       <div className="relative z-10">
          <p className="text-[10px] uppercase tracking-widest font-black opacity-60 mb-1">{label}</p>
          <p className="text-3xl font-black tracking-tight">{value}</p>
          <p className="text-sm font-medium mt-1 opacity-60">{subValue}</p>
       </div>
       <Icon className="absolute -right-4 -bottom-4 w-24 h-24 opacity-10 group-hover:scale-110 transition-transform duration-700 pointer-events-none" />
    </GlassCard>
  );
}

function EarningRule({ icon: Icon, title, desc, reward }: any) {
  return (
    <GlassCard className="p-6 flex items-center gap-6 hover:border-gold/30 transition-all cursor-pointer group">
       <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 group-hover:text-gold group-hover:border-gold/30 transition-all">
          <Icon className="w-8 h-8" />
       </div>
       <div className="flex-1">
          <h4 className="font-bold text-white group-hover:text-gold transition-colors">{title}</h4>
          <p className="text-xs text-white/40 font-medium leading-relaxed mt-1">{desc}</p>
       </div>
       <div className="text-right">
          <p className="text-sm font-black text-gold">{reward}</p>
       </div>
    </GlassCard>
  );
}
