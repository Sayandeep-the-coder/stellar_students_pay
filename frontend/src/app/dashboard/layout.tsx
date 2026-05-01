'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  History, 
  Award, 
  Settings, 
  LogOut, 
  Rocket,
  User,
  BookOpen,
  QrCode
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/stores/auth.store';
import { BottomNavBar } from '@/components/shared/BottomNavBar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, logout, hasHydrated } = useAuthStore();
  const isAuthenticated = !!user && !!token;

  React.useEffect(() => {
    if (hasHydrated && !isAuthenticated && !pathname.includes('/login') && !pathname.includes('/register')) {
      router.push('/login');
    }
  }, [isAuthenticated, hasHydrated, pathname, router]);

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { label: 'Pay', icon: QrCode, href: '/dashboard/pay' },
    { label: 'History', icon: History, href: '/dashboard/wallet' },
    { label: 'Learn', icon: BookOpen, href: '/dashboard/learn' },
    { label: 'Rewards', icon: Award, href: '/dashboard/rewards' },
    { label: 'Profile', icon: User, href: '/dashboard/profile' },
  ];

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    router.push('/');
  };

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gold/20 border-t-gold rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated && !pathname.includes('/login') && !pathname.includes('/register')) return null;

  return (
    <div className="min-h-screen bg-background text-text-primary flex font-sans">
      {/* Sidebar - Desktop */}
      <aside className="w-72 border-r border-white/5 bg-surface/30 backdrop-blur-3xl hidden md:flex flex-col sticky top-0 h-screen">
        <div className="p-8 flex items-center gap-4">
          <div className="w-10 h-10 bg-gradient-to-tr from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,215,0,0.3)]">
            <Rocket className="text-black w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-glow">StellarPay</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-6">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group",
                  isActive 
                    ? "bg-white/10 text-gold shadow-lg border border-gold/20" 
                    : "text-text-secondary hover:text-white hover:bg-white/5"
                )}
              >
                <item.icon className={cn(
                  "w-5 h-5 transition-transform group-hover:scale-110",
                  isActive ? "text-gold drop-shadow-[0_0_8px_rgba(255,215,0,0.5)]" : "text-white/20 group-hover:text-white/60"
                )} />
                <span className="font-semibold tracking-wide">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-6 mt-auto">
          <button
            onClick={handleLogout}
            className="flex items-center gap-4 w-full px-5 py-4 rounded-2xl text-error hover:bg-error/10 transition-all duration-300 group font-bold border border-transparent hover:border-error/20"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="h-16 md:h-24 border-b border-white/5 flex items-center justify-between px-4 md:px-12 bg-background/50 backdrop-blur-xl z-10 sticky top-0">
          <div className="md:hidden w-10 h-10 bg-gold rounded-xl flex items-center justify-center">
             <Rocket className="text-black w-6 h-6" />
          </div>
          
          <h1 className="text-lg md:text-2xl font-bold tracking-tight">
            {navItems.find(item => item.href === pathname)?.label || 'Overview'}
          </h1>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex flex-col items-end mr-3">
              <span className="text-sm font-bold text-white">
                {user?.name}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-gold font-black opacity-80">
                {user?.stellarId}
              </span>
            </div>
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center hover:border-gold/30 transition-colors cursor-pointer overflow-hidden">
               <User className="w-5 h-5 md:w-6 md:h-6 text-white/40" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 bg-gradient-mesh p-4 md:p-12 pb-28 md:pb-12 overflow-x-hidden">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </div>

        {/* Mobile Nav */}
        <BottomNavBar />
      </main>
    </div>
  );
}
