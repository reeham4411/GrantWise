import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GrantWise — Autonomous RFP & Grant Intelligence',
  description: 'Score fit, detect risks, and escalate uncertain RFP and grant opportunities with confidence.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-[#0a0a0b] text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
