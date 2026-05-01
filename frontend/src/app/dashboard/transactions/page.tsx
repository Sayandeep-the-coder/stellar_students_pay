'use client';

import React, { useEffect, useState } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownLeft,
  Calendar,
  Download,
  Info
} from 'lucide-react';
import api from '@/lib/api';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/lib/stores/auth.store';

export default function TransactionsPage() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'send' | 'receive'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | '30d'>('all');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        const res = await api.get('/transactions');
        setTransactions(res.data.transactions || []);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  const filtered = transactions.filter(tx => {
    const isOwner = tx.senderStellarId === user?.stellarId;
    const isRecipient = tx.receiverStellarId === user?.stellarId;
    
    // Classify as receive if it's any type of reward, bonus, or if the user is the receiver of a payment
    const isCredit = ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && isRecipient);
    
    const matchesSearch = tx.memo?.toLowerCase().includes(search.toLowerCase()) || 
                         tx.type?.toLowerCase().includes(search.toLowerCase()) ||
                         tx.senderStellarId?.toLowerCase().includes(search.toLowerCase()) ||
                         tx.receiverStellarId?.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = filterType === 'all' || 
                       (filterType === 'send' && !isCredit) || 
                       (filterType === 'receive' && isCredit);
    
    const txDate = new Date(tx.createdAt);
    const matchesDate = dateFilter === 'all' || 
                       (dateFilter === '30d' && (Date.now() - txDate.getTime() < 30 * 24 * 60 * 60 * 1000));

    return matchesSearch && matchesType && matchesDate;
  });

  const handleExport = () => {
    setIsExporting(true);
    try {
      const headers = ['Date', 'Type', 'Description', 'Amount (INR)', 'Amount (XLM)', 'Status'];
      const rows = filtered.map(tx => [
        new Date(tx.createdAt).toLocaleString(),
        tx.type,
        tx.memo || 'Campus Payment',
        tx.amountINR?.toFixed(2),
        tx.amountXLM?.toFixed(2),
        'Confirmed'
      ]);

      const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `stellar_transactions_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      api.post('/notify/info', { message: 'Transaction history exported successfully' }).catch(() => {});
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-3xl font-black mb-1 md:mb-2 flex items-center gap-2 md:gap-3">
            <History className="text-primary w-6 h-6 md:w-8 md:h-8" />
            Transaction History
          </h2>
          <p className="text-white/40 text-xs md:text-sm">Review all your campus payments, rewards, and transfers.</p>
        </div>
        <button 
          onClick={handleExport}
          disabled={isExporting}
          className="btn-secondary flex items-center justify-center gap-2 text-sm py-2 px-4 disabled:opacity-50"
        >
          <Download className={cn("w-4 h-4", isExporting && "animate-bounce")} /> 
          {isExporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:gap-4">
        <div className="flex-1 relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-white/20 group-focus-within:text-primary transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search by memo or type..."
            className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-primary/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setDateFilter(dateFilter === 'all' ? '30d' : 'all')}
            className={cn(
              "flex-1 md:flex-none px-4 py-3 border rounded-xl flex items-center justify-center gap-2 transition-colors",
              dateFilter === 'all' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/30 text-primary"
            )}
          >
            <Calendar className={cn("w-4 h-4", dateFilter === 'all' ? "text-white/40" : "text-primary")} />
            <span className="text-sm font-medium">{dateFilter === 'all' ? 'All Time' : 'Last 30 Days'}</span>
          </button>
          <button 
            onClick={() => setFilterType(prev => prev === 'all' ? 'send' : prev === 'send' ? 'receive' : 'all')}
            className={cn(
              "flex-1 md:flex-none px-4 py-3 border rounded-xl flex items-center justify-center gap-2 transition-colors",
              filterType === 'all' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/30 text-primary"
            )}
          >
            <Filter className={cn("w-4 h-4", filterType === 'all' ? "text-white/40" : "text-primary")} />
            <span className="text-sm font-medium capitalize">{filterType === 'all' ? 'Type' : filterType}</span>
          </button>
        </div>
      </div>

      {/* Desktop Table — hidden on mobile */}
      <div className="glass-card overflow-hidden hidden md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-white/5 text-[10px] uppercase tracking-[0.2em] font-black text-white/20">
              <th className="px-8 py-6">Transaction</th>
              <th className="px-8 py-6">Status</th>
              <th className="px-8 py-6">Date</th>
              <th className="px-8 py-6 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.length > 0 ? filtered.map((tx, i) => (
              <tr key={i} className="hover:bg-white/2 transition-colors group">
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center",
                      (['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId)) ? 'bg-success/10 text-success' : 'bg-white/5 text-white/40'
                    )}>
                      {(['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId)) ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="font-bold text-white group-hover:text-primary transition-colors">
                        {tx.memo || (tx.type === 'payment' ? (tx.receiverStellarId === user?.stellarId ? `From ${tx.senderStellarId}` : `To ${tx.receiverStellarId}`) : 'Campus Payment')}
                      </div>
                      <div className="text-xs text-white/40 uppercase tracking-widest font-medium">
                        {tx.type?.replace('_', ' ')}
                        {tx.type === 'payment' && (tx.receiverStellarId === user?.stellarId ? ' • Received' : ' • Sent')}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-success shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                    <span className="text-xs font-bold text-white/60">Confirmed</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="text-sm font-medium text-white/40">
                    {new Date(tx.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </td>
                <td className="px-8 py-6 text-right">
                  <div className={cn(
                    "text-lg font-black",
                    (['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId)) ? 'text-success' : 'text-white'
                  )}>
                    {(['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId)) ? '+' : '-'} ₹{tx.amountINR?.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-white/20 font-bold">{tx.amountXLM?.toFixed(2)} XLM</div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={4} className="px-8 py-20 text-center text-white/20">
                  <div className="flex flex-col items-center gap-4">
                    <Info className="w-12 h-12 opacity-20" />
                    <div>No transactions found matching your search.</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List — visible only on mobile */}
      <div className="md:hidden space-y-3">
        {filtered.length > 0 ? filtered.map((tx, i) => {
          const isCredit = ['signup_bonus', 'reward', 'cashback', 'referral_bonus', 'streak_milestone', 'learn_earn'].includes(tx.type) || (tx.type === 'payment' && tx.receiverStellarId === user?.stellarId);
          return (
            <div key={i} className="glass-card flex items-center gap-3 p-4">
              <div className={cn(
                "w-10 h-10 rounded-xl shrink-0 flex items-center justify-center",
                isCredit ? 'bg-success/10 text-success' : 'bg-white/5 text-white/40'
              )}>
                {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm text-white truncate">{tx.memo || 'Campus Payment'}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-success"></div>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest font-black">
                    {tx.type?.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] text-white/20">•</span>
                  <span className="text-[10px] text-white/30 font-medium">
                    {new Date(tx.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={cn(
                  "text-sm font-black",
                  isCredit ? 'text-success' : 'text-white'
                )}>
                  {isCredit ? '+' : '-'} ₹{tx.amountINR?.toFixed(2)}
                </div>
                <div className="text-[10px] text-white/20 font-bold">{tx.amountXLM?.toFixed(2)} XLM</div>
              </div>
            </div>
          );
        }) : (
          <div className="glass-card p-12 text-center text-white/20">
            <div className="flex flex-col items-center gap-4">
              <Info className="w-12 h-12 opacity-20" />
              <div>No transactions found.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
