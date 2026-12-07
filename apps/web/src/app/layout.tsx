import type { Metadata } from 'next';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import { Providers } from '@/providers/Providers';

export const metadata: Metadata = {
  title: 'RailGaadi — Live Train Tracking & Intelligent Travel Companion',
  description:
    'Track Indian Railways journeys on an interactive dark railway map with live status, ETA estimates, route progress, and weather intelligence.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#111827] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
