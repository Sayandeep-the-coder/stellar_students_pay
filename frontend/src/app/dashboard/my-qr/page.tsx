'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { 
  Download, 
  Share2, 
  Copy, 
  Check, 
  ArrowLeft,
  ShieldCheck,
  User
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { useAuthStore } from '@/lib/stores/auth.store';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export default function MyQRPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [copied, setCopied] = React.useState(false);

  const copyId = () => {
    if (user?.stellarId) {
      navigator.clipboard.writeText(user.stellarId);
      setCopied(true);
      toast.success("Stellar ID copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('my-qr-code');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `StellarPay_QR_${user?.name}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };
  
  const handleShare = async () => {
    const shareData = {
      title: 'Pay me on Stellar Student Pay',
      text: `Hey! You can pay me using Stellar Student Pay. My ID is: ${user?.stellarId}`,
      url: window.location.origin
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        toast.success("Payment info copied to clipboard!");
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-8 pb-12">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold">My Payment QR</h2>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 20 }}
      >
        <GlassCard className="p-0 overflow-hidden border-gold/30 shadow-[0_0_50px_rgba(255,215,0,0.1)] relative">
           <div className="bg-linear-to-br from-gold/20 to-orange-500/20 p-8 text-center border-b border-white/5">
              <div className="w-20 h-20 rounded-full bg-white border-4 border-gold mx-auto mb-4 flex items-center justify-center overflow-hidden">
                  <User className="w-10 h-10 text-gold" />
              </div>
              <h3 className="text-2xl font-black text-white">{user?.name}</h3>
              <div 
                onClick={copyId}
                className="inline-flex items-center gap-2 bg-black/40 px-4 py-2 rounded-full mt-4 border border-white/10 cursor-pointer hover:bg-black/60 transition-all group"
              >
                 <span className="text-gold font-bold text-sm">{user?.stellarId}</span>
                 {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-white/40 group-hover:text-white" />}
              </div>
           </div>

           <div className="p-12 flex flex-col items-center bg-white">
              <div className="p-4 rounded-3xl bg-white shadow-2xl">
                 <QRCodeSVG 
                    id="my-qr-code"
                    value={user?.stellarId || 'stellar-student-pay'}
                    size={250}
                    level="H"
                    includeMargin={false}
                    imageSettings={{
                      src: "https://cryptologos.cc/logos/stellar-xlm-logo.png",
                      x: undefined,
                      y: undefined,
                      height: 40,
                      width: 40,
                      excavate: true,
                    }}
                 />
              </div>
              <p className="text-black/40 font-bold uppercase tracking-[0.2em] text-[10px] mt-8">Scan to pay via Stellar Student Pay</p>
           </div>
        </GlassCard>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <button 
           onClick={downloadQR}
           className="flex items-center justify-center gap-3 py-4 rounded-2xl bg-white/5 border border-white/10 font-bold text-white hover:bg-white/10 transition-all shadow-lg"
         >
            <Download className="w-5 h-5" /> Download PNG
         </button>
         <button 
           onClick={handleShare}
           className="flex items-center justify-center gap-3 py-4 rounded-2xl bg-white/5 border border-white/10 font-bold text-white hover:bg-white/10 transition-all shadow-lg"
         >
            <Share2 className="w-5 h-5" /> Share Profile
         </button>
      </div>

      <p className="text-center text-[10px] text-white/20 font-medium uppercase tracking-widest flex items-center justify-center gap-2">
         <ShieldCheck className="w-4 h-4" /> Secure Blockchain Identity
      </p>
    </div>
  );
}
