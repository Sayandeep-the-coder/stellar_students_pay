'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { 
  TrendingUp, 
  Zap, 
  History, 
  ArrowUpRight, 
  ArrowDownLeft,
  Gift,
  CreditCard,
  Scan,
  Shield,
  ChevronRight,
  Plus,
  X,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { XlmAmountDisplay } from '@/components/shared/XlmAmountDisplay';
import { useBalance } from '@/lib/hooks/useBalance';
import { useXlmPrice } from '@/lib/hooks/useXlmPrice';
import { useAuthStore } from '@/lib/stores/auth.store';
import { walletApi } from '@/lib/api/wallet.api';
import { useQuery } from '@tanstack/react-query';
import { formatINR } from '@/lib/utils/format';
import { toast } from 'sonner';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [selectedTx, setSelectedTx] = React.useState<any>(null);
  const { data: balanceData, isLoading: balanceLoading } = useBalance();
  const { data: priceData } = useXlmPrice();
  
  const { data: txData } = useQuery({
    queryKey: ['transactions', user?.stellarId],
    queryFn: async () => {
      const res = await walletApi.getTransactions(1, 5);
      return res.data;
    },
    enabled: !!user?.stellarId
  });

  const isCredit = (tx: any) => {
    return ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || 
           (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId);
  };

  const transactions = txData?.transactions || [];
  const accountExists = (balanceData?.balanceXLM ?? 0) > 0;

  if (balanceLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-gold/20 border-t-gold rounded-full animate-spin" />
        <p className="text-gold font-bold animate-pulse">Syncing with Ledger...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 md:space-y-10">
      {/* Alert Banner */}
      {!accountExists && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="overflow-hidden"
        >
          <div className="p-4 rounded-2xl bg-error/10 border border-error/20 flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-error/20 flex items-center justify-center text-error">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-bold text-error">Wallet Activation Required</div>
                <div className="text-[10px] text-white/60">Your account is not active on the Stellar network. Fund it to start transacting.</div>
              </div>
            </div>
            <Link href="/dashboard/profile">
              <button className="px-4 py-2 bg-error text-black text-[10px] font-black uppercase tracking-widest rounded-lg transition-transform hover:scale-105">Activate</button>
            </Link>
          </div>
        </motion.div>
      )}

      {/* Hero Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Balance Card */}
        <div className="lg:col-span-8">
           <GlassCard className="relative overflow-hidden group p-6 md:p-10 h-full flex flex-col justify-between border-gold/30 bg-linear-to-br from-white/10 to-transparent">
              <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
                 <Scan className="w-64 h-64 -mr-20 -mt-20" />
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4 md:mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gold/10 flex items-center justify-center text-gold">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-gold/60 font-black">Main Ledger Balance</p>
                      <p className="text-sm font-bold text-white/80">{user?.stellarId}</p>
                    </div>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-success/10 border border-success/20 text-success text-[10px] font-bold uppercase tracking-wider">
                    Connected
                  </div>
                </div>

                <div className="mb-6 md:mb-12 text-center lg:text-left">
                   <XlmAmountDisplay 
                      xlmAmount={balanceData?.balanceXLM ?? 0} 
                      xlmPrice={priceData?.xlmPriceINR}
                      size="xl" 
                      className="items-center lg:items-start"
                   />
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mt-auto">
                  <Link href="/dashboard/pay" className="flex-1">
                    <button className="btn-primary flex items-center justify-center gap-3">
                      <Scan className="w-6 h-6" /> Pay & Scan
                    </button>
                  </Link>
                  <button 
                    onClick={() => {
                      toast.info("Ask a friend to scan your QR to add funds!");
                      router.push('/dashboard/my-qr');
                    }}
                    className="flex-1 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-3 group"
                  >
                    <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform" /> Add Funds
                  </button>
                </div>
              </div>
           </GlassCard>
        </div>

        {/* Secondary Stats */}
        <div className="lg:col-span-4 flex flex-col gap-6">
           <GlassCard className="flex-1 flex flex-col justify-between border-violet/30 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-violet/10 blur-3xl -mr-16 -mt-16" />
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-violet/10 flex items-center justify-center text-violet">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Market Price</p>
                  <p className="text-xl font-bold text-violet">₹{priceData?.xlmPriceINR?.toFixed(2) ?? '---'}</p>
                </div>
              </div>
              <div className="mt-8">
                 <p className="text-sm text-white/60 mb-2 font-medium">Stellar (XLM) / INR</p>
                 <div className="flex items-end gap-2 text-success font-bold">
                    <span className="text-2xl">+{((priceData?.xlmPriceINR || 0) % 2 + 1).toFixed(1)}%</span>
                    <span className="text-xs mb-1">Last 24h</span>
                 </div>
              </div>
           </GlassCard>

           <GlassCard className="flex-1 flex flex-col justify-between border-success/30">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-success/10 flex items-center justify-center text-success">
                  <Gift className="w-6 h-6" />
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Total Earned</p>
                  <p className="text-xl font-bold text-success">₹{balanceData?.totalEarnedXLM ? (balanceData.totalEarnedXLM * (priceData?.xlmPriceINR ?? 0)).toFixed(2) : '0.00'}</p>
                </div>
              </div>
               <div className="mt-8">
                 <div className="flex justify-between items-center mb-2">
                    <p className="text-sm text-white/60 font-medium">Rewards Progress</p>
                    <span className="text-xs font-black text-success uppercase tracking-widest">
                       Lvl {balanceData?.rewardLevel ?? 1}
                    </span>
                 </div>
                 <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                    {(() => {
                       const earned = balanceData?.totalEarnedXLM || 0;
                       let target = 10;
                       let base = 0;
                       
                       if (earned >= 500) { target = 1000; base = 500; } // Black Belt maxing out
                       else if (earned >= 200) { target = 500; base = 200; }
                       else if (earned >= 50) { target = 200; base = 50; }
                       else if (earned >= 10) { target = 50; base = 10; }
                       else { target = 10; base = 0; }

                       const progress = ((earned - base) / (target - base)) * 100;
                       
                       return (
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(Math.max(progress, 5), 100)}%` }}
                            className="h-full bg-success shadow-[0_0_10px_rgba(34,197,94,0.5)]" 
                          />
                       );
                    })()}
                 </div>
              </div>
           </GlassCard>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
          <Zap className="text-gold w-5 h-5" /> Quick Services
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6">
          <QuickActionItem icon={Gift} label="Rewards" href="/dashboard/rewards" color="text-gold" />
          <QuickActionItem icon={TrendingUp} label="Leaderboard" href="/dashboard/leaderboard" color="text-violet" />
          <QuickActionItem icon={CreditCard} label="Wallet" href="/dashboard/wallet" color="text-blue-400" />
          <QuickActionItem icon={History} label="My QR" href="/dashboard/my-qr" color="text-success" />
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <History className="text-gold w-5 h-5" /> Recent Activity
          </h3>
          <Link href="/dashboard/transactions" className="text-gold text-sm font-bold flex items-center gap-1 hover:underline">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <GlassCard className="p-0 overflow-hidden divide-y divide-white/5">
          {transactions.length > 0 ? transactions.map((tx: any, i: number) => (
            <TransactionRow key={i} tx={tx} onClick={() => setSelectedTx(tx)} />
          )) : (
            <div className="text-center py-12 text-white/20 italic">
              No recent transactions found on ledger.
            </div>
          )}
        </GlassCard>
      </div>

      {/* Transaction Details Modal */}
      <AnimatePresence>
        {selectedTx && (
          <div className="fixed inset-0 z-100 flex items-end md:items-center justify-center md:p-6 bg-background/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="max-w-md w-full max-h-[90vh] overflow-y-auto"
            >
              <GlassCard className="p-6 md:p-8 space-y-6 md:space-y-8 border-gold/30 shadow-[0_0_50px_rgba(255,215,0,0.1)] relative overflow-hidden rounded-b-none md:rounded-b-2xl">
                <div className="absolute top-0 right-0 p-4">
                  <button 
                    onClick={() => setSelectedTx(null)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-center space-y-3">
                  <div className={cn(
                    "w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl mx-auto flex items-center justify-center border-2",
                    isCredit(selectedTx) 
                      ? 'bg-success/10 border-success/20 text-success' 
                      : 'bg-white/5 border-white/10 text-white/40'
                  )}>
                    {isCredit(selectedTx) 
                      ? <ArrowDownLeft className="w-10 h-10" /> 
                      : <ArrowUpRight className="w-10 h-10" />}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold capitalize">{selectedTx.type.replace('_', ' ')}</h3>
                    <p className="text-sm text-white/40 font-medium">Transaction Details</p>
                  </div>
                </div>

                <div className="p-4 md:p-6 rounded-2xl bg-white/5 border border-white/10 space-y-4 md:space-y-6">
                  <div className="text-center">
                    <div className="text-2xl md:text-3xl font-black text-white">
                      {isCredit(selectedTx) ? '+' : '-'} ₹{selectedTx.amountINR?.toFixed(2)}
                    </div>
                    <div className="text-sm font-bold text-gold/60 mt-1">
                      ≈ {selectedTx.amountXLM?.toFixed(4)} XLM
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <DetailItem label="Status" value="Confirmed" icon={CheckCircle2} iconColor="text-success" />
                    <DetailItem label="Date" value={new Date(selectedTx.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} />
                    <DetailItem label="Description" value={selectedTx.memo || 'Campus Payment'} />
                    <DetailItem label="Network" value="Stellar Testnet" />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <a 
                    href={`https://stellar.expert/explorer/testnet/tx/${selectedTx.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-4 bg-white text-black font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 transition-all"
                  >
                    View on Explorer <ExternalLink className="w-4 h-4" />
                  </a>
                  <button 
                    onClick={() => setSelectedTx(null)}
                    className="w-full py-4 bg-white/5 border border-white/10 text-white/60 font-bold rounded-2xl hover:bg-white/10 transition-all"
                  >
                    Close
                  </button>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DetailItem({ label, value, icon: Icon, iconColor }: { label: string, value: string, icon?: any, iconColor?: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[10px] uppercase tracking-widest text-white/20 font-black">{label}</span>
      <div className="flex items-center gap-2">
        {Icon && <Icon className={cn("w-3 h-3", iconColor)} />}
        <span className="text-xs font-bold text-white/80">{value}</span>
      </div>
    </div>
  );
}

function QuickActionItem({ icon: Icon, label, href, color }: { icon: any, label: string, href: string, color: string }) {
  return (
    <Link href={href}>
      <GlassCard className="flex flex-col items-center gap-3 md:gap-4 hover:bg-white/10 transition-all group cursor-pointer border-white/5 hover:border-gold/20 py-5 md:py-8">
        <div className={cn("w-11 h-11 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300", color)}>
          <Icon className="w-5 h-5 md:w-7 md:h-7" />
        </div>
        <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.15em] md:tracking-[0.2em] text-white/60 group-hover:text-white transition-colors">{label}</span>
      </GlassCard>
    </Link>
  );
}

function TransactionRow({ tx, onClick }: { tx: any, onClick: () => void }) {
  const { user } = useAuthStore();
  const rowIsCredit = ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId);
  return (
    <div 
      onClick={onClick}
      className="flex items-center justify-between p-4 md:p-6 hover:bg-white/5 transition-colors cursor-pointer group"
    >
      <div className="flex items-center gap-3 md:gap-4 min-w-0 flex-1">
        <div className={cn(
          "w-10 h-10 md:w-12 md:h-12 rounded-xl shrink-0 flex items-center justify-center transition-transform group-hover:scale-110",
          rowIsCredit ? 'bg-success/10 text-success' : 'bg-white/5 text-white/40'
        )}>
          {rowIsCredit ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm md:text-base text-white group-hover:text-gold transition-colors truncate">{tx.memo || 'Campus Payment'}</div>
          <div className="text-[10px] uppercase tracking-widest text-white/40 font-black mt-1">
             {new Date(tx.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 ml-2">
        <div className={cn("text-base md:text-lg font-black tracking-tight", rowIsCredit ? 'text-success' : 'text-white')}>
          {rowIsCredit ? '+' : '-'} ₹{tx.amountINR?.toFixed(2)}
        </div>
        <div className="text-[10px] text-gold/40 uppercase tracking-widest font-black mt-1">
           {tx.type.replace('_', ' ')}
        </div>
      </div>
    </div>
  );
}
