import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI product search',
  description: 'Search in plain language with structured outputs',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
