'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, 
  Share2, 
  Download, 
  Home,
  ExternalLink,
  Gift
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { XlmAmountDisplay } from '@/components/shared/XlmAmountDisplay';
import { usePaymentStore } from '@/lib/stores/payment.store';
import { formatINR } from '@/lib/utils/format';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

export default function SuccessPage() {
  const router = useRouter();
  const { receiver, amountINR, amountXLM, txHash, reset } = usePaymentStore();

  useEffect(() => {
    if (!txHash) {
      router.push('/dashboard');
      return;
    }

    // Celebration!
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);

    return () => clearInterval(interval);
  }, [txHash, router]);

  const handleDone = () => {
    reset();
    router.push('/dashboard');
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Payment Receipt - Stellar Student Pay',
      text: `I just paid ₹${amountINR} (${amountXLM.toFixed(4)} XLM) to ${receiver?.name || 'Student'} using Stellar Student Pay!`,
      url: `https://stellar.expert/explorer/testnet/tx/${txHash}`
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} Check it out: ${shareData.url}`);
        toast.success("Receipt info copied to clipboard!");
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  const handleDownload = () => {
    toast.success("Receipt downloaded to your device");
    // In a real app, this would generate a PDF or image
  };

  if (!txHash) return null;

  return (
    <div className="max-w-xl mx-auto space-y-8 pb-12">
      <div className="text-center space-y-6 pt-8">
        <motion.div 
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', damping: 10, stiffness: 100 }}
          className="w-24 h-24 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success mx-auto shadow-[0_0_50px_rgba(0,230,118,0.2)]"
        >
          <CheckCircle2 className="w-12 h-12" />
        </motion.div>
        
        <div>
          <h2 className="text-3xl font-black tracking-tight text-glow">Payment Successful!</h2>
          <p className="text-white/40 font-medium mt-2">Transferred to {receiver?.name || 'Student'}</p>
        </div>
      </div>

      <GlassCard className="p-10 space-y-10 border-success/30 bg-linear-to-br from-success/5 to-transparent text-center">
         <XlmAmountDisplay xlmAmount={amountXLM} inrAmount={amountINR} size="lg" />

         <div className="pt-6 border-t border-white/5 space-y-4">
            <div className="flex justify-between items-center text-sm">
               <span className="text-white/40 font-medium">Recipient ID</span>
               <span className="text-white font-bold">{receiver?.stellar_address}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
               <span className="text-white/40 font-medium">Transaction ID</span>
               <div className="flex items-center gap-2 text-gold font-bold">
                  {txHash.substring(0, 8)}...{txHash.substring(txHash.length - 8)}
                  <a href={`https://stellar.expert/explorer/testnet/tx/${txHash}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4" />
                  </a>
               </div>
            </div>
         </div>

         <div className="p-4 rounded-xl bg-gold/5 border border-gold/10 flex items-center gap-4 text-left">
            <div className="w-10 h-10 rounded-lg bg-gold/10 flex items-center justify-center text-gold">
               <Gift className="w-6 h-6" />
            </div>
            <div>
               <p className="text-xs font-black uppercase tracking-widest text-gold">Cashback Earned</p>
               <p className="text-sm font-bold text-white">₹{(amountINR * 0.02).toFixed(2)} added to rewards</p>
            </div>
         </div>
      </GlassCard>

      <div className="grid grid-cols-2 gap-4">
         <button 
           onClick={handleDownload}
           className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-white/5 font-bold text-white/60 hover:bg-white/10 transition-all"
         >
            <Download className="w-5 h-5" /> Receipt
         </button>
         <button 
           onClick={handleShare}
           className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-white/5 font-bold text-white/60 hover:bg-white/10 transition-all"
         >
            <Share2 className="w-5 h-5" /> Share
         </button>
      </div>

      <button 
        onClick={handleDone}
        className="w-full py-5 bg-white text-black font-black text-xl rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_30px_rgba(255,255,255,0.1)] flex items-center justify-center gap-3"
      >
        <Home className="w-6 h-6" /> Back to Dashboard
      </button>
    </div>
  );
}
