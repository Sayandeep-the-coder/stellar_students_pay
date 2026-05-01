'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Trophy, 
  Medal, 
  Crown, 
  TrendingUp, 
  Search,
  Filter
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { useQuery } from '@tanstack/react-query';
import { rewardsApi } from '@/lib/api/rewards.api';
import { cn } from '@/lib/utils';

export default function LeaderboardPage() {
  const { data: leaderboardData, isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const res = await rewardsApi.getLeaderboard();
      return res.data.leaderboard;
    }
  });

  const topThree = leaderboardData?.slice(0, 3) || [];
  const others = leaderboardData?.slice(3) || [];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-gold/20 border-t-gold rounded-full animate-spin" />
        <p className="text-gold font-bold">Ranking Students...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-10 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl md:text-3xl font-bold flex items-center gap-3">
             <Trophy className="text-gold w-8 h-8" /> Campus Legends
          </h2>
          <p className="text-white/40 font-medium mt-1">Top earners this month across KGEC</p>
        </div>
        
        <div className="flex gap-4">
           <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 w-5 h-5" />
              <input 
                type="text" 
                placeholder="Find student..."
                className="bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-gold/30 text-sm font-medium"
              />
           </div>
           <button className="p-3 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white transition-all">
              <Filter className="w-5 h-5" />
           </button>
        </div>
      </div>

      {/* Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8 items-end max-w-4xl mx-auto pt-6 md:pt-10">
         {/* 2nd Place */}
         <PodiumItem 
           user={topThree[1]} 
           rank={2} 
           color="text-slate-400" 
           bg="bg-slate-400/10" 
           border="border-slate-400/20"
           height="h-56"
         />
         
         {/* 1st Place */}
         <PodiumItem 
           user={topThree[0]} 
           rank={1} 
           color="text-gold" 
           bg="bg-gold/10" 
           border="border-gold/30"
           height="h-72"
           crown
         />

         {/* 3rd Place */}
         <PodiumItem 
           user={topThree[2]} 
           rank={3} 
           color="text-orange-600" 
           bg="bg-orange-600/10" 
           border="border-orange-600/20"
           height="h-44"
         />
      </div>

      {/* Rankings List */}
      <GlassCard className="p-0 overflow-hidden divide-y divide-white/5">
         {others.map((entry: any, i: number) => (
            <div key={i} className="flex items-center justify-between p-4 md:p-6 hover:bg-white/5 transition-colors group">
               <div className="flex items-center gap-6">
                  <span className="text-lg font-black text-white/20 w-8">{i + 4}</span>
                  <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white/40">
                     {entry.name[0]}
                  </div>
                  <div>
                     <p className="font-bold text-white group-hover:text-gold transition-colors">{entry.name}</p>
                     <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">{entry.stellarId}</p>
                  </div>
               </div>
               <div className="text-right">
                  <p className="text-lg font-black text-gold tracking-tight">{entry.totalEarnedXLM?.toFixed(2)} XLM</p>
                  <p className="text-[10px] uppercase tracking-widest text-success font-black flex items-center justify-end gap-1">
                     <TrendingUp className="w-3 h-3" /> Streak: {entry.streak || 0}
                  </p>
               </div>
            </div>
         ))}
      </GlassCard>
    </div>
  );
}

function PodiumItem({ user, rank, color, bg, border, height, crown }: any) {
  if (!user) return <div className={cn("hidden md:block", height)} />;
  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: rank * 0.2 }}
      className="flex flex-col items-center gap-4 group"
    >
       <div className="relative">
          {crown && <Crown className="w-8 h-8 text-gold absolute -top-10 left-1/2 -translate-x-1/2 drop-shadow-[0_0_10px_rgba(255,215,0,0.5)] animate-bounce" />}
          <div className={cn("w-20 h-20 rounded-full border-2 flex items-center justify-center font-bold text-3xl transition-transform group-hover:scale-110", border, bg, color)}>
             {user.name[0]}
          </div>
          <div className={cn("absolute -bottom-2 -right-2 w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black", border, bg, color)}>
             {rank}
          </div>
       </div>
       <div className="text-center">
          <p className="font-black text-white group-hover:text-gold transition-colors">{user.name}</p>
          <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">{user.stellarId}</p>
       </div>
       <div className={cn("w-full rounded-t-3xl border-t border-x flex flex-col items-center justify-center gap-2 p-6 shadow-2xl transition-all group-hover:bg-white/5", height, border, bg)}>
          <span className={cn("text-2xl font-black tracking-tight", color)}>{user.totalEarnedXLM?.toFixed(2)}</span>
          <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">XLM Earned</span>
       </div>
    </motion.div>
  );
}
