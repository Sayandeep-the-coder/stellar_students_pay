import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Toaster } from 'sonner';
import { Providers } from "@/components/Providers";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stellar Student Pay | Campus Payments on Blockchain",
  description: "Seamless campus payments, instant cashback, and blockchain rewards for students.",
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} scroll-smooth antialiased dark`}>
      <body className="bg-background text-text-primary font-sans">
        <Toaster 
          richColors 
          position="top-center"
          theme="dark"
        />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
