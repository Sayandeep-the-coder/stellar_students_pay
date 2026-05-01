'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Search, 
  Filter,
  Copy,
  Check,
  ExternalLink,
  History,
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { XlmAmountDisplay } from '@/components/shared/XlmAmountDisplay';
import { useBalance } from '@/lib/hooks/useBalance';
import { useXlmPrice } from '@/lib/hooks/useXlmPrice';
import { useAuthStore } from '@/lib/stores/auth.store';
import { useQuery } from '@tanstack/react-query';
import { walletApi } from '@/lib/api/wallet.api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function WalletPage() {
  const { user } = useAuthStore();
  const { data: balanceData, isLoading: balanceLoading } = useBalance();
  const { data: priceData } = useXlmPrice();
  const [copied, setCopied] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ['transactions', user?.stellarId, activeFilter],
    queryFn: async () => {
      const res = await walletApi.getTransactions(1, 50);
      return res.data;
    },
    enabled: !!user?.stellarId
  });

  const transactions = txData?.transactions || [];

  const copyAddress = () => {
    if (user?.stellarPublicKey) {
      navigator.clipboard.writeText(user.stellarPublicKey);
      setCopied(true);
      toast.success("Public Key copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const filteredTransactions = transactions.filter((tx: any) => {
    const isReceived = ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId);
    if (activeFilter === 'all') return true;
    if (activeFilter === 'send') return !isReceived;
    if (activeFilter === 'receive') return isReceived;
    return true;
  });

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-3">
             <Wallet className="text-gold w-8 h-8" /> Ledger Assets
          </h2>
          <p className="text-white/40 font-medium mt-1">Manage your XLM and rewards balance</p>
        </div>
        
        <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-2">
           <div className="px-4">
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Public Key</p>
              <p className="text-xs font-bold text-white/60">{user?.stellarPublicKey?.substring(0, 8)}...{user?.stellarPublicKey?.substring(user.stellarPublicKey.length - 8)}</p>
           </div>
           <button 
             onClick={copyAddress}
             className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all text-white/40 hover:text-gold"
           >
              {copied ? <Check className="w-5 h-5 text-success" /> : <Copy className="w-5 h-5" />}
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {/* Balance Overview */}
         <div className="lg:col-span-2">
            <GlassCard className="h-full flex flex-col justify-between p-10 border-gold/20 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
                  <Zap className="w-48 h-48 -mr-10 -mt-10" />
               </div>

               <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-gold/60 font-black mb-2">Available for spending</p>
                  <XlmAmountDisplay 
                    xlmAmount={balanceData?.balanceXLM ?? 0} 
                    xlmPrice={priceData?.xlmPriceINR}
                    size="xl" 
                    className="items-start"
                  />
               </div>

               <div className="flex gap-4 mt-12">
                  <button className="flex-1 py-4 bg-gold text-black font-bold rounded-2xl flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all">
                     <ArrowUpRight className="w-6 h-6" /> Send
                  </button>
                  <button className="flex-1 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl flex items-center justify-center gap-3 hover:bg-white/10 transition-all">
                     <ArrowDownLeft className="w-6 h-6" /> Receive
                  </button>
               </div>
            </GlassCard>
         </div>

         {/* Stats */}
         <div className="space-y-6">
            <GlassCard className="p-6 border-violet/20">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-violet/10 flex items-center justify-center text-violet">
                     <History className="w-6 h-6" />
                  </div>
                  <div>
                     <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Monthly Usage</p>
                     <p className="text-xl font-bold">{transactions.length} Transactions</p>
                  </div>
               </div>
            </GlassCard>

            <GlassCard className="p-6 border-success/20">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center text-success">
                     <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                     <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Ledger Status</p>
                     <p className="text-xl font-bold text-success">Synchronized</p>
                  </div>
               </div>
            </GlassCard>
         </div>
      </div>

      {/* Transaction History with Filters */}
      <div className="space-y-6">
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <h3 className="text-xl font-bold flex items-center gap-3">
               <History className="text-gold w-6 h-6" /> Transaction Ledger
            </h3>

            <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
               {['all', 'send', 'receive'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={cn(
                      "px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                      activeFilter === f ? "bg-white/10 text-white" : "text-white/40 hover:text-white/60"
                    )}
                  >
                    {f}
                  </button>
               ))}
            </div>
         </div>

         <GlassCard className="p-0 overflow-hidden divide-y divide-white/5">
            {txLoading ? (
               <div className="p-12 text-center text-white/20 italic">Loading ledger history...</div>
            ) : filteredTransactions.length > 0 ? (
               filteredTransactions.map((tx: any, i: number) => (
                  <TransactionItem key={i} tx={tx} />
               ))
            ) : (
               <div className="p-12 text-center text-white/20 italic">No matching transactions on the ledger.</div>
            )}
         </GlassCard>
      </div>
    </div>
  );
}

function TransactionItem({ tx }: { tx: any }) {
  const { user } = useAuthStore();
  const isCredit = ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId);
  return (
    <div className="flex items-center justify-between p-6 hover:bg-white/5 transition-colors group cursor-pointer">
       <div className="flex items-center gap-6">
          <div className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:rotate-12",
            isCredit ? 'bg-success/10 text-success' : 'bg-white/5 text-white/40'
          )}>
             {isCredit ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
          </div>
          <div>
             <div className="flex items-center gap-2">
                <span className="font-bold text-white group-hover:text-gold transition-colors">{tx.memo || 'Campus Payment'}</span>
                {tx.txHash && (
                   <a href={`https://stellar.expert/explorer/testnet/tx/${tx.txHash}`} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-3 h-3 text-white/20 hover:text-white" />
                   </a>
                )}
             </div>
             <p className="text-[10px] uppercase tracking-widest text-white/40 font-black mt-1">
                {new Date(tx.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
             </p>
          </div>
       </div>
       <div className="text-right">
          <div className={cn("text-xl font-black tracking-tight", isCredit ? "text-success" : "text-white")}>
             {isCredit ? '+' : '-'} {tx.amountXLM?.toFixed(2)} <span className="text-xs opacity-60">XLM</span>
          </div>
          <div className="text-[10px] text-white/20 font-bold uppercase tracking-widest mt-1">
             ≈ ₹{tx.amountINR?.toFixed(2)}
          </div>
       </div>
    </div>
  );
}
