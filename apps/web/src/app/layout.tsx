import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@seedgw/ui/toast';
import { brandFont } from './fonts';
import './globals.css';
import { APP_NAME } from '@seedgw/config/brand';

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s - ${APP_NAME}` },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={brandFont.variable} suppressHydrationWarning>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
