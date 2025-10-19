'use client';

import { SnackbarProvider } from 'notistack';
import { ReactNode } from 'react';
import { WalletProvider } from '@txnlab/use-wallet-react';
import { walletManager } from '@/lib/walletConfig';

export function ClientProviders({ children }: { children: ReactNode }) {
  return (
    <WalletProvider manager={walletManager}>
      <SnackbarProvider
        maxSnack={3}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        autoHideDuration={5000}
      >
        {children}
      </SnackbarProvider>
    </WalletProvider>
  );
}

