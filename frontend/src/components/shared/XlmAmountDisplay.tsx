import React from 'react';
import { formatINR } from '@/lib/utils/format';
import { cn } from '@/lib/utils';

interface XlmAmountDisplayProps {
  xlmAmount: number;
  inrAmount?: number;
  xlmPrice?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const XlmAmountDisplay = ({ xlmAmount, inrAmount, xlmPrice, size = 'md', className }: XlmAmountDisplayProps) => {
  const calculatedInr = inrAmount ?? (xlmPrice ? xlmAmount * xlmPrice : 0);

  const sizes = {
    sm: { xlm: 'text-lg', inr: 'text-xs' },
    md: { xlm: 'text-2xl', inr: 'text-sm' },
    lg: { xlm: 'text-4xl', inr: 'text-base' },
    xl: { xlm: 'text-6xl', inr: 'text-xl' },
  };

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className={cn("font-bold text-gold text-glow flex items-baseline gap-2", sizes[size].xlm)}>
        {xlmAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        <span className="text-sm font-medium opacity-70">XLM</span>
      </div>
      {calculatedInr > 0 && (
        <div className={cn("text-text-secondary font-medium", sizes[size].inr)}>
          ≈ {formatINR(calculatedInr)}
        </div>
      )}
    </div>
  );
};
