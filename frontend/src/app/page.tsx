'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Zap, 
  ShieldCheck, 
  Award, 
  Smartphone, 
  ArrowRight,
  ChevronRight,
  Star,
  CheckCircle2,
  Globe
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { PrimaryButton } from '@/components/shared/PrimaryButton';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/auth.store';

export default function LandingPage() {
  const router = useRouter();
  const { user, token, hasHydrated } = useAuthStore();

  React.useEffect(() => {
    if (hasHydrated && user && token) {
      router.push('/dashboard');
    }
  }, [hasHydrated, user, token, router]);

  return (
    <div className="min-h-screen bg-background selection:bg-gold/30 selection:text-gold">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-4 md:px-6 py-4 md:py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3 group cursor-pointer">
             <div className="w-10 h-10 rounded-xl bg-gold flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.3)] group-hover:rotate-12 transition-transform">
                <Zap className="text-black w-6 h-6 fill-black" />
             </div>
             <span className="text-xl font-black tracking-tighter text-white">STELLAR <span className="text-gold">PAY</span></span>
          </div>
          
          <div className="hidden md:flex items-center gap-10">
             {['How it Works', 'Rewards', 'Security', 'About'].map((item) => (
                <a key={item} href="#" className="text-sm font-bold text-white/40 hover:text-white transition-colors">{item}</a>
             ))}
          </div>

          <div className="flex items-center gap-2 md:gap-4">
             <Link href="/login" className="text-xs md:text-sm font-bold text-white/60 hover:text-white transition-colors px-3 md:px-6 py-2">Sign In</Link>
             <Link href="/register">
                <PrimaryButton className="py-2 md:py-2.5 px-4 md:px-8 text-xs md:text-sm">Join Now</PrimaryButton>
             </Link>
          </div>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative pt-28 md:pt-40 pb-12 md:pb-20 px-4 md:px-6 overflow-hidden">
          {/* Background Elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none">
             <div className="absolute top-20 left-10 w-96 h-96 bg-gold/10 blur-[120px] rounded-full animate-pulse" />
             <div className="absolute bottom-20 right-10 w-[500px] h-[500px] bg-violet/10 blur-[150px] rounded-full" />
          </div>

          <div className="max-w-7xl mx-auto relative z-10 text-center">
             <motion.div
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.2em] text-gold mb-8 shadow-xl"
             >
                <Globe className="w-4 h-4" /> Powering KGEC Campus Economy
             </motion.div>

             <motion.h1 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.1 }}
               className="text-4xl sm:text-5xl md:text-8xl font-black tracking-tighter leading-[0.9] mb-6 md:mb-10"
             >
                PAYMENT WITHOUT <br />
                <span className="text-glow">BOUNDARIES.</span>
             </motion.h1>

             <motion.p 
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: 0.2 }}
               className="text-sm md:text-xl text-white/40 font-medium max-w-2xl mx-auto mb-8 md:mb-12 leading-relaxed px-2"
             >
                The first production-grade UPI-style campus payment app built on Stellar. Send money, earn rewards, and build your digital legacy.
             </motion.p>

             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               transition={{ delay: 0.3 }}
               className="flex flex-col md:flex-row items-center justify-center gap-6"
             >
                <Link href="/register">
                   <PrimaryButton className="text-base md:text-xl py-4 md:py-6 px-8 md:px-12 group">
                      Get Started Free <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                   </PrimaryButton>
                </Link>
                <button 
                  onClick={() => toast.info("Coming Soon: Interactive Demo is being prepared!")}
                  className="flex items-center gap-3 px-6 md:px-10 py-4 md:py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-bold hover:bg-white/10 transition-all"
                >
                   Watch Demo <PlayIcon className="w-5 h-5" />
                </button>
             </motion.div>

             {/* Stats */}
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               transition={{ delay: 0.5 }}
               className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 max-w-4xl mx-auto mt-12 md:mt-24 pt-8 md:pt-12 border-t border-white/5"
             >
                <div className="text-center">
                   <p className="text-xl md:text-3xl font-black text-white">5000+</p>
                   <p className="text-xs font-bold text-white/20 uppercase tracking-widest mt-1">Students</p>
                </div>
                <div className="text-center">
                   <p className="text-xl md:text-3xl font-black text-white">0.5s</p>
                   <p className="text-xs font-bold text-white/20 uppercase tracking-widest mt-1">Settlement</p>
                </div>
                <div className="text-center">
                   <p className="text-xl md:text-3xl font-black text-white">2%</p>
                   <p className="text-xs font-bold text-white/20 uppercase tracking-widest mt-1">Cashback</p>
                </div>
                <div className="text-center">
                   <p className="text-xl md:text-3xl font-black text-white">99.9%</p>
                   <p className="text-xs font-bold text-white/20 uppercase tracking-widest mt-1">Uptime</p>
                </div>
             </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 md:py-32 px-4 md:px-6">
           <div className="max-w-7xl mx-auto">
              <div className="text-center mb-20 space-y-4">
                 <h2 className="text-2xl md:text-5xl font-black tracking-tight">Built for the <span className="text-gold">Future.</span></h2>
                 <p className="text-white/40 font-medium max-w-xl mx-auto">Everything you need from a modern payment app, supercharged by blockchain technology.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 <FeatureCard 
                    icon={Smartphone}
                    title="UPI Simplicity"
                    desc="Scan-and-pay at canteens or send to friends using just their Stellar ID. No complex wallet addresses."
                 />
                 <FeatureCard 
                    icon={Award}
                    title="Automatic Rewards"
                    desc="Earn 2% XLM cashback on every transaction instantly. Build streaks to unlock milestone bonuses."
                 />
                 <FeatureCard 
                    icon={ShieldCheck}
                    title="Self-Custodial"
                    desc="You own your keys. Your money is secured by the Stellar blockchain, not a central bank."
                 />
              </div>
           </div>
        </section>

        {/* Social Proof / Trust */}
        <section className="py-20 bg-white/5 border-y border-white/5 overflow-hidden">
           <div className="flex items-center gap-20 animate-scroll whitespace-nowrap opacity-20">
              {Array(10).fill('STOCKED AT KGEC CANTEEN').map((t, i) => (
                 <span key={i} className="text-4xl font-black tracking-tighter">{t}</span>
              ))}
           </div>
        </section>
      </main>

      <footer className="py-12 md:py-20 px-4 md:px-6 border-t border-white/5">
         <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            <div className="col-span-2 space-y-4 md:space-y-6">
               <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gold flex items-center justify-center">
                     <Zap className="text-black w-5 h-5 fill-black" />
                  </div>
                  <span className="text-lg font-black tracking-tighter text-white">STELLAR <span className="text-gold">PAY</span></span>
               </div>
               <p className="text-white/40 text-sm max-w-xs leading-relaxed">Modernizing campus payments for the next generation of students using Stellar blockchain technology.</p>
            </div>
            
            <div className="space-y-4">
               <h4 className="font-bold text-white">Platform</h4>
               <ul className="space-y-2 text-sm text-white/40 font-medium">
                  <li><a href="#" className="hover:text-gold transition-colors">Documentation</a></li>
                  <li><a href="#" className="hover:text-gold transition-colors">Privacy Policy</a></li>
                  <li><a href="#" className="hover:text-gold transition-colors">Terms of Service</a></li>
               </ul>
            </div>

            <div className="space-y-4">
               <h4 className="font-bold text-white">Connect</h4>
               <ul className="space-y-2 text-sm text-white/40 font-medium">
                  <li><a href="#" className="hover:text-gold transition-colors">Twitter (X)</a></li>
                  <li><a href="#" className="hover:text-gold transition-colors">Discord</a></li>
                  <li><a href="#" className="hover:text-gold transition-colors">GitHub</a></li>
               </ul>
            </div>
         </div>
         <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/5 text-center text-xs font-bold text-white/20 uppercase tracking-widest">
            © 2026 Stellar Student Pay — Built on Stellar
         </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc }: any) {
  return (
    <GlassCard className="p-6 md:p-10 space-y-4 md:space-y-6 hover:border-gold/30 transition-all group">
       <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 group-hover:text-gold group-hover:border-gold/30 transition-all">
          <Icon className="w-8 h-8" />
       </div>
       <div className="space-y-4">
          <h3 className="text-xl md:text-2xl font-bold">{title}</h3>
          <p className="text-white/40 font-medium leading-relaxed">{desc}</p>
       </div>
    </GlassCard>
  );
}

function PlayIcon(props: any) {
  return (
    <svg 
      {...props}
      viewBox="0 0 24 24" 
      fill="currentColor" 
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M7 6v12l10-6-10-6z" />
    </svg>
  );
}
