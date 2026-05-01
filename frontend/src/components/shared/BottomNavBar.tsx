'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Scan, Send, Gift, User, History } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: Home, label: 'Home', href: '/dashboard' },
  { icon: Scan, label: 'Pay', href: '/dashboard/pay' },
  { icon: Gift, label: 'Rewards', href: '/dashboard/rewards' },
  { icon: History, label: 'History', href: '/dashboard/transactions' },
  { icon: User, label: 'Profile', href: '/dashboard/profile' },
];

export const BottomNavBar = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="bg-background/80 backdrop-blur-2xl border-t border-white/10 px-4 py-3 pb-safe-offset-2">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 transition-all duration-300",
                  isActive ? "text-gold scale-110" : "text-white/40 hover:text-white"
                )}
              >
                <item.icon className={cn("w-6 h-6", isActive && "drop-shadow-[0_0_8px_rgba(255,215,0,0.5)]")} />
                <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
