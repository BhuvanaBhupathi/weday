import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WEday — Collaborative Software Engineering Workspace',
  description:
    'Build. Collaborate. Ship Smarter. Connect requirements, system architecture, source code, CI testing, and AI intelligence in one workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full ${inter.variable} ${ibmPlexMono.variable}`}>
      <body className="h-full w-full bg-[#F5F6FA] text-[#111827] antialiased font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
