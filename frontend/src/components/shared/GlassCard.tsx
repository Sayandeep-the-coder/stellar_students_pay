import React from 'react';
import { cn } from '@/lib/utils';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export const GlassCard = ({ children, className }: GlassCardProps) => {
  return (
    <div className={cn(
      "bg-white/5 backdrop-blur-xl border border-gold/20 rounded-2xl p-6",
      className
    )}>
      {children}
    </div>
  );
};
