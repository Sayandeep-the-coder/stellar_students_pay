'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface PrimaryButtonProps extends HTMLMotionProps<"button"> {
  loading?: boolean;
}

export const PrimaryButton = ({ children, className, loading, disabled, ...props }: PrimaryButtonProps) => {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      whileHover={{ scale: 1.02 }}
      disabled={loading || disabled}
      className={cn(
        "btn-primary flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100",
        className
      )}
      {...props}
    >
      {loading ? (
        <div className="w-6 h-6 border-2 border-black/30 border-t-black rounded-full animate-spin" />
      ) : (
        children
      )}
    </motion.button>
  );
};
