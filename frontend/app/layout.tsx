import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono, Doto } from 'next/font/google';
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

const doto = Doto({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WEday — Collaborative Software Engineering Workspace',
  description:
    'Plan it, build it, review it, ship it. Connect requirements, architecture, source code, CI telemetry, and GitHub workflows in one workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full ${inter.variable} ${ibmPlexMono.variable} ${doto.variable}`}>
      <body className="h-full w-full bg-[#F8F7F4] text-[#141418] antialiased font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
