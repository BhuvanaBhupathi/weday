import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono, Nunito_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-nunito',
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
  applicationName: 'WEday',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/favicon.ico'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full ${inter.variable} ${nunitoSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="h-full w-full bg-[#F5F6FA] text-[#191927] antialiased font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
