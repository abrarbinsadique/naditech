import './globals.css';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import { Providers } from "@/components/Providers";
import { ThemeProvider } from '@/contexts/ThemeContext';
import { IBM_Plex_Sans_Arabic, Space_Grotesk, DM_Sans } from 'next/font/google';
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/react";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500", "600", "700"], variable: '--font-arabic' });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: '--font-heading' });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: '--font-body' });

export const metadata: Metadata = {
  title: "Nadi Tech | نادي تك",
  description: "المنصة الأولى لإدارة الأكاديميات الرياضية",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${ibmPlexArabic.variable} ${spaceGrotesk.variable} ${dmSans.variable} ${ibmPlexArabic.className}`}>
        <ThemeProvider>
          <Providers>
            <Navbar />
            <main className="main-content">
              {children}
            </main>
            <SpeedInsights />
            <Analytics />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
