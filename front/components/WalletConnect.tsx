'use client';

import React, { useState, useEffect } from 'react';
import { Wallet, LogOut, CheckCircle } from 'lucide-react';
import { useWallet } from '@txnlab/use-wallet-react';
import algosdk from 'algosdk';
import * as ed25519 from '@noble/ed25519';
import { canonify } from 'canonify';
import { Button } from './ui/Button';
import { formatAddress } from '@/lib/algorand';
import { useToast } from './ui/Toast';

export function WalletConnect() {
  const { activeAddress, activeWallet, signData, wallets } = useWallet();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { showToast } = useToast();

  // Prevent hydration mismatch by only showing wallet state after mount
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleAuth = async () => {
    try {
      if (!activeAddress) {
        throw new Error('No active account');
      }

      if (!activeWallet?.canSignData) {
        throw new Error('Current wallet does not support data signing');
      }

      setIsAuthenticating(true);
      showToast('Preparing authentication request...', 'info');

      // Create SIWA request
      const siwaRequest = {
        domain: typeof window !== 'undefined' ? window.location.host : 'localhost',
        chain_id: '283', // Algorand TestNet
        account_address: activeAddress,
        type: 'ed25519',
        uri: typeof window !== 'undefined' ? window.location.origin : 'http://localhost',
        version: '1',
        'issued-at': new Date().toISOString(),
      };

      // Convert request to base64
      const dataString = canonify(siwaRequest);
      if (!dataString) throw Error('Invalid JSON');
      const data = btoa(dataString);

      showToast('Please sign the authentication message in your wallet...', 'info');

      // Sign data with authentication scope
      const metadata: any = { scope: 'auth', encoding: 'base64' };
      const resp = await signData(data, metadata);

      // Verify signature
      const enc = new TextEncoder();
      const clientDataJsonHash = await crypto.subtle.digest('SHA-256', enc.encode(dataString));
      const authenticatorDataHash = await crypto.subtle.digest('SHA-256', new Uint8Array(resp.authenticatorData));

      const toSign = new Uint8Array(64);
      toSign.set(new Uint8Array(clientDataJsonHash), 0);
      toSign.set(new Uint8Array(authenticatorDataHash), 32);

      const pubKey = algosdk.Address.fromString(activeAddress).publicKey;
      const isValid = await ed25519.verifyAsync(resp.signature, toSign, pubKey);

      if (!isValid) {
        throw new Error('Verification Failed');
      }

      setIsAuthenticated(true);
      showToast('Successfully authenticated!', 'success');
    } catch (error) {
      console.error('Error signing data:', error);
      const message = error instanceof Error ? error.message : 'Failed to authenticate';
      showToast(message, 'error');
      setIsAuthenticated(false);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleConnect = async () => {
    try {
      if (wallets && wallets.length > 0) {
        // If there's only one wallet, connect directly
        if (wallets.length === 1) {
          await wallets[0].connect();
        } else {
          // Connect to first available wallet (Pera by default based on config)
          const peraWallet = wallets.find((w) => w.id === 'lute');
          if (peraWallet) {
            await peraWallet.connect();
          } else {
            await wallets[0].connect();
          }
        }
      }
    } catch (error) {
      console.error('Error connecting wallet:', error);
      const message = error instanceof Error ? error.message : 'Failed to connect wallet';
      showToast(message, 'error');
    }
  };

  const handleDisconnect = async () => {
    try {
      if (activeWallet) {
        await activeWallet.disconnect();
        setIsAuthenticated(false);
        showToast('Wallet disconnected', 'info');
      }
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      const message = error instanceof Error ? error.message : 'Failed to disconnect wallet';
      showToast(message, 'error');
    }
  };

  // Show placeholder during SSR and initial mount
  if (!isMounted) {
    return (
      <Button
        variant="primary"
        size="md"
        disabled
      >
        <Wallet className="mr-2 w-4 h-4" />
        Connect Wallet
      </Button>
    );
  }

  if (activeAddress && activeWallet) {
    return (
      <div className="flex items-center gap-3">
        <div className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 flex items-center gap-2">
          <p className="text-white font-mono text-sm">{formatAddress(activeAddress)}</p>
          {isAuthenticated && <CheckCircle className="w-4 h-4 text-green-400" />}
        </div>
        {!isAuthenticated ? (
          <Button
            variant="primary"
            size="sm"
            onClick={handleAuth}
            isLoading={isAuthenticating}
            disabled={isAuthenticating}
          >
            Sign In
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={handleDisconnect}>
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      variant="primary"
      size="md"
      onClick={handleConnect}
    >
      <Wallet className="mr-2 w-4 h-4" />
      Connect Wallet
    </Button>
  );
}
