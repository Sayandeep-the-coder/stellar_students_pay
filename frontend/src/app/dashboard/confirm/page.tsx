'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Info, 
  ShieldCheck, 
  ChevronRight,
  Wallet
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { PrimaryButton } from '@/components/shared/PrimaryButton';
import { XlmAmountDisplay } from '@/components/shared/XlmAmountDisplay';
import { usePaymentStore } from '@/lib/stores/payment.store';
import { useXlmPrice } from '@/lib/hooks/useXlmPrice';
import { paymentApi } from '@/lib/api/payment.api';
import { toast } from 'sonner';
import { formatINR } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

export default function ConfirmPage() {
  const router = useRouter();
  const { receiver, amountINR, setAmount, setMemo, memo, setStep, setTxHash, setError, reset } = usePaymentStore();
  const { data: priceData } = useXlmPrice();
  
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [localAmount, setLocalAmount] = useState(amountINR > 0 ? amountINR.toString() : '');

  useEffect(() => {
    if (!receiver) {
      router.push('/dashboard/pay');
    }
  }, [receiver, router]);

  const xlmPrice = priceData?.xlmPriceINR || 1;
  const xlmAmount = parseFloat(localAmount) / xlmPrice;

  const handleProcessPayment = async () => {
    if (pin.length !== 6) {
      toast.error("Enter 6-digit PIN");
      return;
    }

    setProcessing(true);
    setStep('processing');

    try {
      const amount = parseFloat(localAmount);
      setAmount(amount, amount / xlmPrice);

      const res = await paymentApi.pay({
        receiverStellarId: receiver?.stellar_address || '',
        amountINR: amount,
        walletPassword: pin, // We use PIN as the encryption key/password
        memo: memo || `Payment to ${receiver?.name || 'Student'}`
      });

      setTxHash(res.data.txHash);
      setStep('success');
      router.push('/dashboard/success');
    } catch (err: any) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Payment failed";
      toast.error(msg);
      setError(msg);
      setStep('failed');
      setShowPin(false);
      setPin('');
    } finally {
      setProcessing(false);
    }
  };

  if (!receiver) return null;

  return (
    <div className="max-w-xl mx-auto space-y-4 md:space-y-8 pb-12">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold">Review Payment</h2>
      </div>

      {/* Receiver Info */}
      <GlassCard className="flex items-center gap-4 border-gold/30">
         <div className="w-16 h-16 rounded-full bg-linear-to-tr from-gold/20 to-orange-500/20 flex items-center justify-center border border-gold/20">
            <span className="text-2xl font-bold text-gold">{receiver.name?.[0] || 'U'}</span>
         </div>
         <div className="flex-1">
            <h3 className="text-xl font-bold">{receiver.name || 'Anonymous User'}</h3>
            <p className="text-sm text-gold/60 font-medium tracking-wide">{receiver.stellar_address}</p>
            {receiver.college && (
               <p className="text-[10px] uppercase tracking-widest text-white/40 font-black mt-1">{receiver.college}</p>
            )}
         </div>
      </GlassCard>

      {/* Amount Entry */}
      <GlassCard className="p-5 md:p-10 space-y-6 md:space-y-8">
         <div className="text-center space-y-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black">Enter Amount in INR</p>
            <div className="flex items-center justify-center gap-2">
               <span className="text-4xl font-bold text-white/20">₹</span>
               <input 
                  type="number" 
                  value={localAmount}
                  onChange={(e) => setLocalAmount(e.target.value)}
                  placeholder="0.00"
                  autoFocus
                  className="bg-transparent text-4xl md:text-6xl font-black text-white outline-none w-full max-w-[200px] text-center placeholder:text-white/5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
               />
            </div>
            {xlmAmount > 0 && (
               <motion.div 
                 initial={{ opacity: 0, y: 10 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="text-gold/60 font-bold"
               >
                  ≈ {xlmAmount.toFixed(4)} XLM
               </motion.div>
            )}
         </div>

         <div className="space-y-4">
            <div className="space-y-2">
               <label className="text-[10px] uppercase tracking-widest text-white/40 font-black ml-1">Memo (Optional)</label>
               <input 
                  type="text" 
                  placeholder="What's this for?"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:border-gold/30 outline-none transition-all text-sm font-medium"
               />
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
               <div className="flex justify-between text-xs font-medium">
                  <span className="text-white/40">Network Fee</span>
                  <span className="text-success">Free</span>
               </div>
               <div className="flex justify-between text-xs font-medium">
                  <span className="text-white/40">Cashback (2%)</span>
                  <span className="text-gold">+ ₹{(parseFloat(localAmount || '0') * 0.02).toFixed(2)}</span>
               </div>
            </div>
         </div>

         <PrimaryButton 
            disabled={!localAmount || parseFloat(localAmount) <= 0}
            onClick={() => setShowPin(true)}
         >
            Pay Now <ChevronRight className="w-5 h-5" />
         </PrimaryButton>
      </GlassCard>

      {/* PIN Dialog Overlay */}
      <AnimatePresence>
        {showPin && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-100 flex items-center justify-center p-6 bg-background/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-md w-full"
            >
              <GlassCard className="p-6 md:p-10 space-y-6 md:space-y-8 border-gold/50 shadow-[0_0_50px_rgba(255,215,0,0.1)]">
                 <div className="text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-gold/10 flex items-center justify-center text-gold mx-auto border border-gold/20">
                       <ShieldCheck className="w-8 h-8" />
                    </div>
                    <div>
                       <h3 className="text-xl font-bold">Secure Authorization</h3>
                       <p className="text-sm text-white/40 font-medium mt-1">
                         {processing ? "Syncing with Stellar ledger..." : "Enter your 6-digit Wallet PIN to sign"}
                       </p>
                    </div>
                 </div>

                 <div className="flex justify-center gap-3 relative">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                       <div 
                        key={i}
                        className={cn(
                          "w-10 h-12 md:w-12 md:h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-black transition-all",
                          pin[i] ? "border-gold text-gold bg-gold/5" : "border-white/10 bg-white/5"
                        )}
                       >
                          {pin[i] ? '●' : ''}
                       </div>
                    ))}
                    <input 
                      type="password"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      autoFocus
                      className="absolute opacity-0 inset-0 cursor-default"
                    />
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    <button 
                       disabled={processing}
                       onClick={() => setShowPin(false)}
                       className="py-4 rounded-2xl bg-white/5 font-bold text-white/60 hover:bg-white/10 transition-all"
                    >
                       Cancel
                    </button>
                    <button 
                       disabled={pin.length !== 6 || processing}
                       onClick={handleProcessPayment}
                       className="py-4 rounded-2xl bg-gold text-black font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(255,215,0,0.3)] flex items-center justify-center gap-2"
                    >
                       {processing ? (
                          <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                       ) : (
                          <>Confirm <ChevronRight className="w-5 h-5" /></>
                       )}
                    </button>
                 </div>

                 <p className="text-center text-[10px] text-white/20 font-medium uppercase tracking-widest flex items-center justify-center gap-2">
                    <ShieldCheck className="w-3 h-3" /> End-to-end Encrypted
                 </p>
              </GlassCard>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

