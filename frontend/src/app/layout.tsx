import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/site-header';
import { Providers } from '@/components/providers';
import { LAMP_SCRIPT } from '@/lib/lamp';
import './globals.css';

const heading = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-heading' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body' });

export const metadata: Metadata = {
  title: { default: 'Lamplight', template: '%s | Lamplight' },
  description: 'Things for a desk after dark. A demo shop with a cart and checkout.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script below sets data-lamp before React starts, so the server HTML
    // and the page differ in that one attribute, on purpose
    <html lang="en" className={`${heading.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LAMP_SCRIPT }} />
        {/* Asks the Dark Reader extension to stay out. It edits the HTML before
            React starts, and the shop has a dark theme of its own */}
        <meta name="darkreader-lock" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <footer className="mt-24 border-t border-line">
            <p className="mx-auto max-w-7xl px-4 py-8 text-sm text-ink-subtle sm:px-8">
              Lamplight is a demo shop. Nothing here is really for sale.
            </p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
