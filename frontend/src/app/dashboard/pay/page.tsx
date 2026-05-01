'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Scan, 
  User, 
  ArrowLeft, 
  Search, 
  CheckCircle2, 
  AlertCircle,
  X,
  ChevronRight
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { PrimaryButton } from '@/components/shared/PrimaryButton';
import { federationApi } from '@/lib/api/federation.api';
import { usePaymentStore } from '@/lib/stores/payment.store';
import { Html5Qrcode } from 'html5-qrcode';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { walletApi } from '@/lib/api/wallet.api';

type Tab = 'scan' | 'id';

export default function PayPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('scan');
  const [isScannerStarted, setIsScannerStarted] = useState(false);
  const [stellarId, setStellarId] = useState('');
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const { setReceiver, setStep, reset } = usePaymentStore();

  useEffect(() => {
    reset(); // Reset payment state on mount
  }, [reset]);

  const { data: txData } = useQuery({
    queryKey: ['transactions', 20],
    queryFn: async () => {
      const res = await walletApi.getTransactions(1, 20);
      return res.data;
    }
  });

  const recentContacts = React.useMemo(() => {
    if (!txData?.transactions) return [];
    const contactsMap = new Map();
    txData.transactions.forEach((tx: any) => {
      if (tx.type === 'send' && tx.receiverId) {
        const name = tx.receiverName || tx.receiverId.split('@')[0] || tx.receiverId.split('*')[0];
        contactsMap.set(tx.receiverId, { name, id: tx.receiverId });
      } else if (tx.type === 'receive' && tx.senderId) {
        const name = tx.senderName || tx.senderId.split('@')[0] || tx.senderId.split('*')[0];
        contactsMap.set(tx.senderId, { name, id: tx.senderId });
      }
    });
    return Array.from(contactsMap.values()).slice(0, 5);
  }, [txData]);

  useEffect(() => {
    let html5QrCode: Html5Qrcode | null = null;

    if (activeTab === 'scan' && isScannerStarted) {
      html5QrCode = new Html5Qrcode("reader");
      
      const config = { fps: 10, qrbox: { width: 250, height: 250 } };

      const startCamera = async () => {
        try {
          const devices = await Html5Qrcode.getCameras();
          if (devices && devices.length > 0) {
            // Prefer back camera if available
            const backCamera = devices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear'));
            const cameraId = backCamera ? backCamera.id : devices[0].id;
            
            await html5QrCode?.start(
              cameraId, 
              config, 
              (decodedText) => {
                toast.success("QR Scanned!");
                handleResolve(decodedText);
              },
              (errorMessage) => {}
            );
            setCameraError(null);
          } else {
            setCameraError("No camera devices found. Make sure your camera is connected.");
          }
        } catch (err: any) {
          console.error("Camera error:", err);
          if (err.toString().includes("NotAllowedError")) {
            setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
          } else {
            setCameraError("Camera is currently unavailable. It might be in use by another app.");
          }
        }
      };

      startCamera();

      return () => {
        if (html5QrCode?.isScanning) {
          html5QrCode.stop().then(() => {
            html5QrCode?.clear();
          }).catch(err => console.error("Failed to stop scanner", err));
        }
      };
    }
  }, [activeTab, isScannerStarted]);

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const html5QrCode = new Html5Qrcode("reader");
    try {
      const decodedText = await html5QrCode.scanFile(file, true);
      toast.success("QR Code detected!");
      handleResolve(decodedText);
    } catch (err) {
      toast.error("No valid QR code found in the image.");
    } finally {
      setLoading(false);
      html5QrCode.clear();
    }
  };

  function onScanSuccess(decodedText: string) {
    // Handle QR contents (expecting Stellar ID or payment URL)
    console.log(`Scan result: ${decodedText}`);
    handleResolve(decodedText);
  }

  function onScanFailure(error: any) {
    // console.warn(`Code scan error = ${error}`);
  }

  const handleResolve = async (id: string) => {
    if (!id.includes('*') && !id.includes('@')) {
       toast.error("Invalid Stellar ID format");
       return;
    }

    setLoading(true);
    try {
      const res = await federationApi.resolve(id.toLowerCase());
      setReceiver(res.data);
      setStep('entering_amount');
      router.push('/dashboard/confirm');
    } catch (err) {
      toast.error("Could not resolve Stellar ID");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold">Send Payment</h2>
      </div>

      <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
        <button           onClick={() => {
             setActiveTab('scan');
             setIsScannerStarted(false);
           }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all",
            activeTab === 'scan' ? "bg-gold text-black shadow-lg" : "text-white/40 hover:text-white"
          )}
        >
          <Scan className="w-5 h-5" /> Scan QR
        </button>
        <button 
          onClick={() => setActiveTab('id')}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all",
            activeTab === 'id' ? "bg-gold text-black shadow-lg" : "text-white/40 hover:text-white"
          )}
        >
          <User className="w-5 h-5" /> Stellar ID
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'scan' ? (
          <motion.div
            key="scan"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            <GlassCard className="p-0 overflow-hidden bg-black/60 border-gold/20 aspect-square md:aspect-auto md:min-h-[400px] relative group">
               <div id="reader" className="w-full h-full"></div>
               
               {!isScannerStarted && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-6 z-20 bg-black/40 backdrop-blur-md">
                   <div className="w-20 h-20 rounded-3xl bg-gold/10 border border-gold/20 flex items-center justify-center text-gold shadow-[0_0_30px_rgba(255,215,0,0.1)]">
                      <Scan className="w-10 h-10" />
                   </div>
                   <div className="space-y-2">
                      <p className="text-xl font-bold text-white">Ready to Scan?</p>
                      <p className="text-sm text-white/40 max-w-[200px] mx-auto">Click below to enable camera and scan payment QR codes</p>
                   </div>
                   <button 
                     onClick={() => setIsScannerStarted(true)}
                     className="px-10 py-4 bg-gold text-black font-black rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-[0_0_30px_rgba(255,215,0,0.2)]"
                   >
                     Start Scanner
                   </button>
                 </div>
               )}

               {cameraError && isScannerStarted && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-4 z-10 bg-black/80 backdrop-blur-sm">
                   <div className="w-16 h-16 rounded-full bg-error/10 flex items-center justify-center text-error">
                      <AlertCircle className="w-8 h-8" />
                   </div>
                   <div>
                      <p className="font-bold text-white">Scanner Unavailable</p>
                      <p className="text-sm text-white/40 mt-1 max-w-[250px] mx-auto">{cameraError}</p>
                   </div>
                   <div className="flex flex-col gap-3 w-full">
                      <button 
                        onClick={() => window.location.reload()}
                        className="w-full py-3 bg-white text-black font-bold rounded-xl transition-all hover:bg-white/90"
                      >
                        Try Again
                      </button>
                      <label className="w-full py-3 bg-white/5 border border-white/10 text-white/60 font-bold rounded-xl cursor-pointer hover:bg-white/10 transition-all">
                        <span>Scan from Gallery</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileScan} />
                      </label>
                   </div>
                 </div>
               )}

               {/* Scanning Overlay UI */}
               {isScannerStarted && !cameraError && (
                 <div className="absolute inset-0 pointer-events-none z-10">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250px] h-[250px] border-2 border-gold/50 rounded-3xl shadow-[0_0_0_100vw_rgba(0,0,0,0.4)]">
                       <motion.div 
                         animate={{ y: [0, 250, 0] }}
                         transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                         className="h-0.5 w-full bg-gold shadow-[0_0_15px_rgba(255,215,0,0.8)]"
                       />
                    </div>
                 </div>
               )}
            </GlassCard>
            <div className="text-center text-white/40 text-sm font-medium">
               Align the QR code within the frame to scan
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="id"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <GlassCard className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-gold font-black opacity-60 ml-1">Recipient ID</label>
                <div className="relative">
                   <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 w-6 h-6" />
                   <input 
                      type="text" 
                      placeholder="e.g. sayan@kgec.stellar"
                      value={stellarId}
                      onChange={(e) => setStellarId(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-14 pr-4 focus:border-gold/50 outline-none transition-all text-lg font-medium placeholder:text-white/10"
                   />
                </div>
              </div>

              <PrimaryButton 
                loading={loading}
                onClick={() => handleResolve(stellarId)}
                disabled={!stellarId}
              >
                Continue <ChevronRight className="w-5 h-5" />
              </PrimaryButton>
            </GlassCard>

            <div className="grid grid-cols-1 gap-4">
               <p className="text-[10px] uppercase tracking-widest text-white/20 font-black ml-1">Recent Contacts</p>
               <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                  {recentContacts.length > 0 ? (
                    recentContacts.map((contact) => (
                      <RecentContact 
                        key={contact.id} 
                        name={contact.name} 
                        id={contact.id} 
                        onClick={() => handleResolve(contact.id)}
                      />
                    ))
                  ) : (
                    <div className="text-xs text-white/20 italic p-4">No recent contacts found.</div>
                  )}
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RecentContact({ name, id, onClick }: { name: string, id: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 min-w-[80px] group">
       <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-gold/50 group-hover:bg-white/10 transition-all">
          <span className="text-xl font-bold text-white/40 group-hover:text-gold capitalize">{name[0]}</span>
       </div>
       <span className="text-xs font-medium text-white/60 group-hover:text-white truncate w-full text-center">{name}</span>
    </button>
  );
}

