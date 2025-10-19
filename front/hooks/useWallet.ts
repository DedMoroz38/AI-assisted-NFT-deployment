'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { PeraWalletConnect } from '@perawallet/connect';
import algosdk, { Address } from 'algosdk';
import type { TransactionSignerAccount } from '@algorandfoundation/algokit-utils/types/account';

let peraWallet: PeraWalletConnect | null = null;

export function useWallet() {
  const [accountAddress, setAccountAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize wallet and handle reconnection
  useEffect(() => {
    // Initialize Pera Wallet only on client side
    if (typeof window !== 'undefined' && !peraWallet) {
      peraWallet = new PeraWalletConnect({
        shouldShowSignTxnToast: true,
      });

      // Handle disconnect
      peraWallet.connector?.on('disconnect', () => {
        setAccountAddress(null);
      });
    }

    // Always try to reconnect session when component mounts
    if (peraWallet) {
      peraWallet
        .reconnectSession()
        .then((accounts) => {
          if (accounts.length > 0) {
            setAccountAddress(accounts[0]);
          }
          setIsInitialized(true);
        })
        .catch(() => {
          setIsInitialized(true);
        });
    }
  }, []);

  // Handle visibility change to reconnect when user returns to tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && peraWallet) {
        peraWallet
          .reconnectSession()
          .then((accounts) => {
            if (accounts.length > 0) {
              setAccountAddress(accounts[0]);
            }
          })
          .catch(() => {
            // Session doesn't exist, user is disconnected
            setAccountAddress(null);
          });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const connect = useCallback(async () => {
    if (!peraWallet) {
      throw new Error('Pera Wallet not initialized');
    }

    setIsConnecting(true);
    try {
      const accounts = await peraWallet.connect();
      if (accounts.length > 0) {
        setAccountAddress(accounts[0]);
      }
    } catch (error) {
      console.error('Error connecting to Pera Wallet:', error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (!peraWallet) return;

    try {
      await peraWallet.disconnect();
      setAccountAddress(null);
    } catch (error) {
      console.error('Error disconnecting from Pera Wallet:', error);
    }
  }, []);

  const signTransaction = useCallback(
    async (txnBytes: Uint8Array[]) => {
      if (!peraWallet || !accountAddress) {
        throw new Error('Wallet not connected');
      }

      try {
        // Decode transaction from bytes to get Transaction object
        // Each transaction should be in its own group (array)
        const txnGroups = txnBytes.map((bytes) => {
          const decoded = algosdk.decodeUnsignedTransaction(bytes);
          return [{ txn: decoded, signers: [accountAddress] }];
        });

        const signedTxn = await peraWallet.signTransaction(txnGroups);
        return signedTxn;
      } catch (error) {
        console.error('Error signing transaction:', error);
        throw error;
      }
    },
    [accountAddress]
  );

  // Create transaction signer compatible with AlgorandClient
  const transactionSigner = useMemo(() => {
    if (!peraWallet || !accountAddress) return undefined;

    const wallet = peraWallet;
    return async (
      txnGroup: algosdk.Transaction[],
      indexesToSign: number[]
    ): Promise<Uint8Array[]> => {
      // Format transactions for Pera Wallet
      const txnsToSign = txnGroup.map((txn, index) => ({
        txn,
        signers: indexesToSign.includes(index) ? [accountAddress] : [],
      }));

      const signedTxns = await wallet.signTransaction([txnsToSign]);
      return signedTxns;
    };
  }, [accountAddress]);

  // Create signer account object for AlgorandClient
  const signerAccount = useMemo((): TransactionSignerAccount | undefined => {
    if (!accountAddress || !transactionSigner) return undefined;

    return {
      addr: Address.fromString(accountAddress),
      signer: transactionSigner,
    };
  }, [accountAddress, transactionSigner]);

  return {
    accountAddress,
    activeAddress: accountAddress, // Alias for compatibility
    isConnected: !!accountAddress,
    isConnecting,
    isInitialized,
    connect,
    disconnect,
    signTransaction,
    transactionSigner,
    signer: signerAccount, // For AlgorandClient
  };
}
