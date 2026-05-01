'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { 
  Rocket, 
  BookOpen, 
  CheckCircle2, 
  Play, 
  Clock, 
  Award,
  Zap,
  ArrowRight,
  Shield,
  Coins,
  Code
} from 'lucide-react';
import { GlassCard } from '@/components/shared/GlassCard';
import { cn } from '@/lib/utils';

const modules = [
  {
    title: 'Financial Literacy 101',
    description: 'Learn the basics of budgeting, saving, and investing for students.',
    reward: '2.50 XLM',
    duration: '15 mins',
    completed: true,
    category: 'Finance',
    icon: Coins,
    color: 'text-gold'
  },
  {
    title: 'Stellar Blockchain Basics',
    description: 'Understand how the Stellar network works and what makes it fast.',
    reward: '5.00 XLM',
    duration: '20 mins',
    completed: false,
    category: 'Crypto',
    icon: Rocket,
    color: 'text-violet'
  },
  {
    title: 'Safe Online Spending',
    description: 'Best practices for securing your wallet and avoiding common scams.',
    reward: '3.00 XLM',
    duration: '10 mins',
    completed: false,
    category: 'Security',
    icon: Shield,
    color: 'text-success'
  },
  {
    title: 'Building on Soroban',
    description: 'An introduction to writing smart contracts on the Stellar network.',
    reward: '10.00 XLM',
    duration: '45 mins',
    completed: false,
    category: 'Dev',
    icon: Code,
    color: 'text-blue-500'
  },
];

export default function LearnPage() {
  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-3">
             <BookOpen className="text-gold w-8 h-8" /> Educational Hub
          </h2>
          <p className="text-white/40 font-medium mt-1">Grow your knowledge and earn XLM rewards</p>
        </div>
        
        <GlassCard className="py-3 px-6 border-gold/20 flex items-center gap-3">
           <Award className="w-6 h-6 text-gold" />
           <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-black">Certification</p>
              <p className="text-sm font-black text-white">25% Completed</p>
           </div>
        </GlassCard>
      </div>

      {/* Featured Course */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="relative overflow-hidden rounded-4xl bg-background border border-gold/20 p-10 group cursor-pointer shadow-2xl"
      >
        <div className="absolute right-0 top-0 p-12 opacity-5 group-hover:opacity-10 transition-opacity duration-700 pointer-events-none">
           <Rocket className="w-64 h-64 -mr-16 -mt-16" />
        </div>
        
        <div className="relative z-10 space-y-6 max-w-2xl">
           <div className="inline-flex items-center gap-2 bg-gold/10 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-gold border border-gold/20">
              <Zap className="w-3 h-3 fill-gold" /> Featured Program
           </div>
           
           <h3 className="text-4xl font-black leading-tight text-white group-hover:text-gold transition-colors">Mastering Digital Assets on Campus</h3>
           <p className="text-white/60 font-medium text-lg leading-relaxed">A comprehensive guide to using Stellar Student Pay for all your campus needs. Complete this program to unlock a special NFT badge and 10 XLM!</p>
           
           <div className="flex flex-wrap items-center gap-8 pt-4">
              <button className="bg-gold text-black font-black px-10 py-4 rounded-2xl flex items-center gap-3 hover:scale-[1.05] transition-transform shadow-[0_0_30px_rgba(255,215,0,0.2)]">
                 <Play className="w-5 h-5 fill-black" /> Start Journey
              </button>
              
              <div className="flex gap-8">
                 <div className="flex flex-col">
                    <span className="text-xl font-black text-white">10.00 XLM</span>
                    <span className="text-[10px] uppercase font-bold text-white/20 tracking-widest">Reward Pool</span>
                 </div>
                 <div className="flex flex-col">
                    <span className="text-xl font-black text-white">45 Mins</span>
                    <span className="text-[10px] uppercase font-bold text-white/20 tracking-widest">Duration</span>
                 </div>
              </div>
           </div>
        </div>
      </motion.div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         {modules.map((module, i) => (
            <GlassCard key={i} className="p-8 flex flex-col justify-between hover:border-gold/30 transition-all group">
               <div className="space-y-6">
                  <div className="flex items-center justify-between">
                     <div className={cn("w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center transition-all group-hover:border-gold/30", module.color)}>
                        <module.icon className="w-8 h-8" />
                     </div>
                     {module.completed ? (
                        <div className="flex items-center gap-2 text-success text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-success/10 rounded-full border border-success/20">
                           <CheckCircle2 className="w-3 h-3" /> Completed
                        </div>
                     ) : (
                        <div className="text-[10px] uppercase tracking-widest font-black text-white/20 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                           {module.category}
                        </div>
                     )}
                  </div>
                  
                  <div>
                     <h4 className="text-2xl font-bold text-white group-hover:text-gold transition-colors">{module.title}</h4>
                     <p className="text-white/40 font-medium leading-relaxed mt-2">{module.description}</p>
                  </div>
               </div>

               <div className="mt-10 flex items-center justify-between pt-8 border-t border-white/5">
                  <div className="flex items-center gap-6">
                     <div className="flex items-center gap-2 text-white/40 font-bold text-sm">
                        <Clock className="w-4 h-4" /> {module.duration}
                     </div>
                     <div className="text-gold font-black text-sm">{module.reward}</div>
                  </div>
                  
                  <button className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                    module.completed 
                      ? "bg-success/10 text-success border border-success/20" 
                      : "bg-white/5 text-white/40 hover:bg-white/10 hover:text-white border border-white/10"
                  )}>
                    {module.completed ? 'Review' : 'Start'} <ArrowRight className="w-4 h-4" />
                  </button>
               </div>
            </GlassCard>
         ))}
      </div>
    </div>
  );
}
