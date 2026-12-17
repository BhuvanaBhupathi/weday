import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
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
    'Connect requirements, system architecture, source code, CI tests, and GitHub workflows in one workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark h-full ${inter.variable} ${ibmPlexMono.variable}`}>
      <body className="h-full w-full bg-[#0B0D14] text-[#EEF0F5] antialiased font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
