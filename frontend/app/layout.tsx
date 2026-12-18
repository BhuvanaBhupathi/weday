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
  title: 'WEday — AI-Powered Collaborative Engineering Workspace',
  description:
    'Build Smarter. Develop Together. Connect requirements, architecture, source code, CI testing, and AI intelligence in one workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark h-full ${inter.variable} ${ibmPlexMono.variable}`}>
      <body className="h-full w-full bg-[#080912] text-[#F8FAFC] antialiased font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
