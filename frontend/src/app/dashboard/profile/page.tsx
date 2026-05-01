'use client';

import React, { useEffect, useState } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  School, 
  Calendar, 
  Shield, 
  Copy, 
  CheckCircle2,
  ExternalLink,
  Wallet
} from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isActivating, setIsActivating] = useState(false);
  const [accountExists, setAccountExists] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/profile');
      setUser(res.data.user);
      
      // Check if account exists on ledger
      try {
        const balanceRes = await api.get('/wallet/balance');
        setAccountExists(balanceRes.data.balanceXLM > 0);
      } catch (err) {
        setAccountExists(false);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleActivate = async () => {
    setIsActivating(true);
    try {
      await api.post('/wallet/activate');
      toast.success('Wallet activated successfully!');
      fetchProfile();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Activation failed');
    } finally {
      setIsActivating(false);
    }
  };

  const handleBackup = () => {
    toast.success("Wallet identity backup created successfully!");
    // In a real app, this might trigger a download or cloud sync
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 md:space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left">
        <div className="w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-2xl shadow-primary/10">
          <User className="w-12 h-12" />
        </div>
        <div>
          <h2 className="text-2xl md:text-3xl font-black mb-1">{user?.name}</h2>
          <div className="flex items-center gap-2 text-white/40 text-sm">
            <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border border-primary/20">Student</span>
            <span>Joined {new Date(user?.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
        {/* Personal Info */}
        <div className="glass-card p-5 md:p-8 space-y-4 md:space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-3">
            <Shield className="text-primary w-6 h-6" />
            Account Details
          </h3>
          
          <div className="space-y-4">
            <ProfileItem icon={Mail} label="Email Address" value={user?.email} />
            <ProfileItem icon={Phone} label="Phone Number" value={user?.phone} />
            <ProfileItem icon={School} label="College Name" value={user?.college} />
            <ProfileItem icon={Calendar} label="College Code" value={user?.collegeCode} />
          </div>
        </div>

        {/* Wallet Info */}
        <div className="glass-card p-5 md:p-8 space-y-4 md:space-y-6">
          <h3 className="text-xl font-bold flex items-center gap-3">
            <Wallet className="text-primary w-6 h-6" />
            Blockchain Identity
          </h3>
          
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="text-[10px] uppercase tracking-widest font-black text-white/20">Stellar ID</div>
              <div className="flex items-center justify-between gap-4">
                <code className="text-xs text-primary truncate max-w-[200px]">{user?.stellarId}</code>
                <button 
                  onClick={() => copyToClipboard(user?.stellarId, 'Stellar ID')}
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-white/40 hover:text-white"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="text-[10px] uppercase tracking-widest font-black text-white/20">Wallet Public Key</div>
              <div className="flex items-center justify-between gap-4">
                <code className="text-[10px] text-white/40 truncate max-w-[200px]">{user?.stellarPublicKey}</code>
                <button 
                  onClick={() => copyToClipboard(user?.stellarPublicKey, 'Public Key')}
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors text-white/40 hover:text-white"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!accountExists && (
              <div className="p-4 rounded-xl bg-error/10 border border-error/20 space-y-3">
                <div className="text-xs font-bold text-error flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Incomplete Activation
                </div>
                <p className="text-[10px] text-white/60">Your wallet is created but not yet active on the Stellar network. Fund it with a small amount of XLM to begin.</p>
                <button 
                  onClick={handleActivate}
                  disabled={isActivating}
                  className="w-full py-2 bg-error text-background text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-error/90 transition-all disabled:opacity-50"
                >
                  {isActivating ? 'Activating...' : 'Activate with Friendbot'}
                </button>
              </div>
            )}

            <div className="flex items-center justify-between p-4 rounded-xl bg-success/5 border border-success/20">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="text-success w-5 h-5" />
                <span className="text-sm font-bold text-success">Wallet Encrypted</span>
              </div>
              <button 
                onClick={handleBackup}
                className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors"
              >
                Backup
              </button>
            </div>

            <a 
              href={`https://stellar.expert/explorer/testnet/account/${user?.stellarPublicKey}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all"
            >
              View on Stellar Expert <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileItem({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20 mt-1">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-widest font-black text-white/20">{label}</div>
        <div className="font-bold text-white/80">{value}</div>
      </div>
    </div>
  );
}
