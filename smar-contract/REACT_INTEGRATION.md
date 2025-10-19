# React Integration Guide - NFT Prompt Registry

This guide shows how to integrate the NFT Prompt Registry smart contract into a React.js frontend application.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Project Setup](#project-setup)
4. [Core Integration Components](#core-integration-components)
5. [Reading Prompts](#reading-prompts)
6. [Writing Prompts](#writing-prompts)
7. [Complete Example Components](#complete-example-components)
8. [Wallet Integration](#wallet-integration)
9. [Best Practices](#best-practices)

---

## Prerequisites

- Node.js 16+ and npm/yarn
- React 18+
- Basic understanding of React hooks
- Algorand wallet (Pera Wallet, Defly, etc.)

---

## Installation

Install required dependencies:

```bash
npm install algosdk @blockshake/defly-connect @perawallet/connect @txnlab/use-wallet
# or
yarn add algosdk @blockshake/defly-connect @perawallet/connect @txnlab/use-wallet
```

Optional (for better UX):
```bash
npm install @tanstack/react-query react-hot-toast
```

---

## Project Setup

### 1. Create Configuration File

Create `src/config/algorand.js`:

```javascript
// src/config/algorand.js

export const ALGORAND_CONFIG = {
  // Network configuration
  network: 'testnet', // or 'mainnet'

  // Algod client configuration
  algodServer: 'https://testnet-api.algonode.cloud',
  algodToken: '',
  algodPort: 443,

  // Contract configuration
  appId: 748019417, // Your deployed contract App ID
  appAddress: 'KCXWJXCT5O3IZYINUSUDDUJ5BHIZ6KMXH56NSX27MOLB3UOTZ7TUTX2DMA',

  // ABI methods
  methods: {
    storePrompt: 'store_prompt',
    getPrompt: 'get_prompt',
    getCreator: 'get_creator',
    updateCreator: 'update_creator',
  },
};

// ARC-32 Contract specification (copy from NFTPromptRegistry.arc32.json)
export const CONTRACT_ABI = {
  name: 'NFTPromptRegistry',
  methods: [
    {
      name: 'store_prompt',
      args: [
        { type: 'uint64', name: 'asset_id' },
        { type: 'string', name: 'prompt' },
      ],
      returns: { type: 'void' },
    },
    {
      name: 'get_prompt',
      args: [{ type: 'uint64', name: 'asset_id' }],
      returns: { type: 'string' },
    },
    {
      name: 'get_creator',
      args: [],
      returns: { type: 'address' },
    },
    {
      name: 'update_creator',
      args: [{ type: 'address', name: 'new_creator' }],
      returns: { type: 'void' },
    },
  ],
};
```

---

## Core Integration Components

### 2. Create Algorand Service

Create `src/services/algorandService.js`:

```javascript
// src/services/algorandService.js

import algosdk from 'algosdk';
import { ALGORAND_CONFIG, CONTRACT_ABI } from '../config/algorand';

/**
 * Initialize Algod client
 */
export const getAlgodClient = () => {
  return new algosdk.Algodv2(
    ALGORAND_CONFIG.algodToken,
    ALGORAND_CONFIG.algodServer,
    ALGORAND_CONFIG.algodPort
  );
};

/**
 * Get contract ABI
 */
export const getContractABI = () => {
  return new algosdk.ABIContract(CONTRACT_ABI);
};

/**
 * Create an atomic transaction composer for contract calls
 */
export const createAtomicTransactionComposer = () => {
  return new algosdk.AtomicTransactionComposer();
};

/**
 * Get suggested transaction parameters
 */
export const getSuggestedParams = async () => {
  const algodClient = getAlgodClient();
  return await algodClient.getTransactionParams().do();
};

/**
 * Wait for transaction confirmation
 */
export const waitForConfirmation = async (txId, timeout = 4) => {
  const algodClient = getAlgodClient();

  if (txId == null) {
    throw new Error('Invalid transaction ID');
  }

  let lastRound = (await algodClient.status().do())['last-round'];

  while (true) {
    const pendingInfo = await algodClient
      .pendingTransactionInformation(txId)
      .do();

    if (pendingInfo['confirmed-round'] !== null && pendingInfo['confirmed-round'] > 0) {
      return pendingInfo;
    }

    if (pendingInfo['pool-error'] != null && pendingInfo['pool-error'].length > 0) {
      throw new Error(`Transaction rejected: ${pendingInfo['pool-error']}`);
    }

    lastRound++;
    await algodClient.statusAfterBlock(lastRound).do();
  }
};
```

---

## Reading Prompts

### 3. Create Read Hook

Create `src/hooks/useReadPrompt.js`:

```javascript
// src/hooks/useReadPrompt.js

import { useState, useEffect } from 'react';
import algosdk from 'algosdk';
import { getAlgodClient, getContractABI, getSuggestedParams } from '../services/algorandService';
import { ALGORAND_CONFIG } from '../config/algorand';

/**
 * Hook to read prompts from the contract
 * This doesn't require wallet connection - it's a read-only operation
 */
export const useReadPrompt = (assetId) => {
  const [prompt, setPrompt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPrompt = async () => {
    if (!assetId) {
      setPrompt(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const algodClient = getAlgodClient();
      const contract = getContractABI();
      const suggestedParams = await getSuggestedParams();

      // Create atomic transaction composer
      const atc = new algosdk.AtomicTransactionComposer();

      // Get the method
      const method = contract.getMethodByName('get_prompt');

      // Add method call (no signer needed for read-only)
      atc.addMethodCall({
        appID: ALGORAND_CONFIG.appId,
        method: method,
        methodArgs: [assetId],
        sender: algosdk.generateAccount().addr, // Dummy sender for simulation
        suggestedParams: suggestedParams,
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });

      // Simulate the transaction (doesn't send to network)
      const result = await atc.simulate(algodClient);

      // Extract the return value
      const returnValue = result.methodResults[0].returnValue;
      const promptText = returnValue;

      setPrompt(promptText);
    } catch (err) {
      console.error('Error fetching prompt:', err);
      setError(err.message || 'Failed to fetch prompt');
      setPrompt(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrompt();
  }, [assetId]);

  return { prompt, loading, error, refetch: fetchPrompt };
};
```

### 4. Read Component Example

Create `src/components/PromptReader.jsx`:

```javascript
// src/components/PromptReader.jsx

import React, { useState } from 'react';
import { useReadPrompt } from '../hooks/useReadPrompt';

export const PromptReader = () => {
  const [assetId, setAssetId] = useState('');
  const [searchAssetId, setSearchAssetId] = useState(null);
  const { prompt, loading, error, refetch } = useReadPrompt(searchAssetId);

  const handleSearch = (e) => {
    e.preventDefault();
    if (assetId) {
      setSearchAssetId(parseInt(assetId));
    }
  };

  return (
    <div className="prompt-reader">
      <h2>Read NFT Prompt</h2>

      <form onSubmit={handleSearch}>
        <input
          type="number"
          placeholder="Enter NFT Asset ID"
          value={assetId}
          onChange={(e) => setAssetId(e.target.value)}
          className="input"
        />
        <button type="submit" disabled={!assetId || loading}>
          {loading ? 'Loading...' : 'Search'}
        </button>
      </form>

      {error && (
        <div className="error">
          <p>Error: {error}</p>
        </div>
      )}

      {prompt && (
        <div className="prompt-result">
          <h3>Prompt for Asset #{searchAssetId}</h3>
          <p>{prompt}</p>
          <button onClick={refetch}>Refresh</button>
        </div>
      )}

      {!loading && !error && !prompt && searchAssetId && (
        <div className="no-result">
          <p>No prompt found for Asset #{searchAssetId}</p>
        </div>
      )}
    </div>
  );
};
```

---

## Writing Prompts

### 5. Create Write Hook

Create `src/hooks/useWritePrompt.js`:

```javascript
// src/hooks/useWritePrompt.js

import { useState } from 'react';
import algosdk from 'algosdk';
import {
  getAlgodClient,
  getContractABI,
  getSuggestedParams,
  waitForConfirmation
} from '../services/algorandService';
import { ALGORAND_CONFIG } from '../config/algorand';

/**
 * Hook to write prompts to the contract
 * Requires wallet connection
 */
export const useWritePrompt = (walletAddress, signTransactions) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [txId, setTxId] = useState(null);

  const storePrompt = async (assetId, promptText) => {
    if (!walletAddress) {
      throw new Error('Wallet not connected');
    }

    if (!promptText || promptText.trim().length === 0) {
      throw new Error('Prompt cannot be empty');
    }

    setLoading(true);
    setError(null);
    setTxId(null);

    try {
      const algodClient = getAlgodClient();
      const contract = getContractABI();
      const suggestedParams = await getSuggestedParams();

      // Create atomic transaction composer
      const atc = new algosdk.AtomicTransactionComposer();

      // Get the method
      const method = contract.getMethodByName('store_prompt');

      // Add method call
      atc.addMethodCall({
        appID: ALGORAND_CONFIG.appId,
        method: method,
        methodArgs: [assetId, promptText],
        sender: walletAddress,
        suggestedParams: suggestedParams,
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
        signer: {
          addr: walletAddress,
          signTxn: async (txnGroup) => {
            // Sign with wallet
            const signed = await signTransactions(
              txnGroup.map(txn => algosdk.encodeUnsignedTransaction(txn))
            );
            return signed;
          },
        },
      });

      // Execute the transaction
      const result = await atc.execute(algodClient, 4);

      const transactionId = result.txIDs[0];
      setTxId(transactionId);

      // Wait for confirmation
      await waitForConfirmation(transactionId);

      return {
        success: true,
        txId: transactionId,
        assetId,
        prompt: promptText,
      };
    } catch (err) {
      console.error('Error storing prompt:', err);
      const errorMessage = err.message || 'Failed to store prompt';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return { storePrompt, loading, error, txId };
};
```

### 6. Write Component Example

Create `src/components/PromptWriter.jsx`:

```javascript
// src/components/PromptWriter.jsx

import React, { useState } from 'react';
import { useWritePrompt } from '../hooks/useWritePrompt';

export const PromptWriter = ({ walletAddress, signTransactions }) => {
  const [assetId, setAssetId] = useState('');
  const [prompt, setPrompt] = useState('');
  const { storePrompt, loading, error, txId } = useWritePrompt(
    walletAddress,
    signTransactions
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const result = await storePrompt(parseInt(assetId), prompt);

      // Success!
      alert(`Prompt stored successfully!\nTransaction: ${result.txId}`);

      // Clear form
      setAssetId('');
      setPrompt('');
    } catch (err) {
      // Error handled by hook
      console.error(err);
    }
  };

  if (!walletAddress) {
    return (
      <div className="prompt-writer">
        <h2>Store NFT Prompt</h2>
        <p>Please connect your wallet to store prompts</p>
      </div>
    );
  }

  return (
    <div className="prompt-writer">
      <h2>Store NFT Prompt</h2>
      <p className="wallet-info">Connected: {walletAddress}</p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>NFT Asset ID</label>
          <input
            type="number"
            placeholder="Enter NFT Asset ID"
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
            required
            className="input"
          />
        </div>

        <div className="form-group">
          <label>AI Generation Prompt</label>
          <textarea
            placeholder="Enter the AI prompt for this NFT..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            required
            rows={4}
            className="textarea"
          />
          <small>{prompt.length} characters</small>
        </div>

        <button
          type="submit"
          disabled={!assetId || !prompt || loading}
          className="button-primary"
        >
          {loading ? 'Storing...' : 'Store Prompt'}
        </button>
      </form>

      {error && (
        <div className="error">
          <p>Error: {error}</p>
        </div>
      )}

      {txId && (
        <div className="success">
          <p>Success! Transaction ID: {txId}</p>
          <a
            href={`https://testnet.algoexplorer.io/tx/${txId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on AlgoExplorer
          </a>
        </div>
      )}
    </div>
  );
};
```

---

## Wallet Integration

### 7. Wallet Provider Setup

Create `src/providers/WalletProvider.jsx`:

```javascript
// src/providers/WalletProvider.jsx

import React, { createContext, useContext, useState, useEffect } from 'react';
import { PeraWalletConnect } from '@perawallet/connect';
import { DeflyWalletConnect } from '@blockshake/defly-connect';

const WalletContext = createContext(null);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [peraWallet] = useState(() => new PeraWalletConnect());
  const [deflyWallet] = useState(() => new DeflyWalletConnect());
  const [accounts, setAccounts] = useState([]);
  const [activeAccount, setActiveAccount] = useState(null);
  const [walletType, setWalletType] = useState(null);

  // Check for reconnection on mount
  useEffect(() => {
    peraWallet.reconnectSession().then((accounts) => {
      if (accounts.length > 0) {
        setAccounts(accounts);
        setActiveAccount(accounts[0]);
        setWalletType('pera');
      }
    }).catch(console.error);
  }, [peraWallet]);

  const connectPera = async () => {
    try {
      const newAccounts = await peraWallet.connect();
      setAccounts(newAccounts);
      setActiveAccount(newAccounts[0]);
      setWalletType('pera');
      return newAccounts[0];
    } catch (error) {
      console.error('Pera connection error:', error);
      throw error;
    }
  };

  const connectDefly = async () => {
    try {
      const newAccounts = await deflyWallet.connect();
      setAccounts(newAccounts);
      setActiveAccount(newAccounts[0]);
      setWalletType('defly');
      return newAccounts[0];
    } catch (error) {
      console.error('Defly connection error:', error);
      throw error;
    }
  };

  const disconnect = async () => {
    try {
      if (walletType === 'pera') {
        await peraWallet.disconnect();
      } else if (walletType === 'defly') {
        await deflyWallet.disconnect();
      }

      setAccounts([]);
      setActiveAccount(null);
      setWalletType(null);
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  };

  const signTransactions = async (txnGroup) => {
    if (!walletType) {
      throw new Error('No wallet connected');
    }

    try {
      if (walletType === 'pera') {
        return await peraWallet.signTransaction([txnGroup]);
      } else if (walletType === 'defly') {
        return await deflyWallet.signTransaction([txnGroup]);
      }
    } catch (error) {
      console.error('Transaction signing error:', error);
      throw error;
    }
  };

  const value = {
    accounts,
    activeAccount,
    walletType,
    connectPera,
    connectDefly,
    disconnect,
    signTransactions,
    isConnected: !!activeAccount,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};
```

### 8. Wallet Connect Button

Create `src/components/WalletConnect.jsx`:

```javascript
// src/components/WalletConnect.jsx

import React from 'react';
import { useWallet } from '../providers/WalletProvider';

export const WalletConnect = () => {
  const {
    activeAccount,
    isConnected,
    connectPera,
    connectDefly,
    disconnect
  } = useWallet();

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isConnected) {
    return (
      <div className="wallet-connected">
        <span>Connected: {formatAddress(activeAccount)}</span>
        <button onClick={disconnect} className="button-secondary">
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="wallet-connect">
      <h3>Connect Your Wallet</h3>
      <div className="wallet-buttons">
        <button onClick={connectPera} className="button-pera">
          Connect Pera Wallet
        </button>
        <button onClick={connectDefly} className="button-defly">
          Connect Defly Wallet
        </button>
      </div>
    </div>
  );
};
```

---

## Complete Example Components

### 9. Main App Component

Create `src/App.jsx`:

```javascript
// src/App.jsx

import React from 'react';
import { WalletProvider, useWallet } from './providers/WalletProvider';
import { WalletConnect } from './components/WalletConnect';
import { PromptReader } from './components/PromptReader';
import { PromptWriter } from './components/PromptWriter';
import './App.css';

const AppContent = () => {
  const { activeAccount, signTransactions } = useWallet();

  return (
    <div className="app">
      <header>
        <h1>NFT Prompt Registry</h1>
        <WalletConnect />
      </header>

      <main>
        <section className="section">
          <PromptReader />
        </section>

        <section className="section">
          <PromptWriter
            walletAddress={activeAccount}
            signTransactions={signTransactions}
          />
        </section>
      </main>

      <footer>
        <p>App ID: 748019417 | Network: TestNet</p>
      </footer>
    </div>
  );
};

function App() {
  return (
    <WalletProvider>
      <AppContent />
    </WalletProvider>
  );
}

export default App;
```

### 10. Basic Styling

Create `src/App.css`:

```css
/* src/App.css */

.app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-bottom: 2px solid #e5e7eb;
  margin-bottom: 40px;
}

header h1 {
  margin: 0;
  color: #1f2937;
}

.section {
  background: white;
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.section h2 {
  margin-top: 0;
  color: #1f2937;
}

.input,
.textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  margin-bottom: 12px;
}

.textarea {
  resize: vertical;
  font-family: inherit;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #374151;
}

button {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.button-primary {
  background: #3b82f6;
  color: white;
}

.button-primary:hover:not(:disabled) {
  background: #2563eb;
}

.button-primary:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}

.button-secondary {
  background: #6b7280;
  color: white;
}

.button-secondary:hover {
  background: #4b5563;
}

.wallet-connect {
  text-align: center;
}

.wallet-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
}

.wallet-connected {
  display: flex;
  align-items: center;
  gap: 12px;
}

.error {
  background: #fee2e2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 12px;
  border-radius: 6px;
  margin-top: 12px;
}

.success {
  background: #d1fae5;
  border: 1px solid #a7f3d0;
  color: #065f46;
  padding: 12px;
  border-radius: 6px;
  margin-top: 12px;
}

.prompt-result {
  background: #f3f4f6;
  padding: 16px;
  border-radius: 6px;
  margin-top: 16px;
}

.prompt-result h3 {
  margin-top: 0;
  color: #1f2937;
}

footer {
  text-align: center;
  padding: 20px 0;
  color: #6b7280;
  border-top: 1px solid #e5e7eb;
  margin-top: 40px;
}
```

---

## Best Practices

### Security

1. **Never store private keys** in your frontend code
2. **Always use wallet providers** for signing transactions
3. **Validate user inputs** before sending transactions
4. **Show transaction previews** before signing

### User Experience

1. **Show loading states** during blockchain operations
2. **Display clear error messages** when transactions fail
3. **Provide transaction links** to explorers
4. **Cache read operations** to reduce API calls
5. **Show estimated fees** before transactions

### Performance

1. **Use React Query** for better data fetching:
```javascript
import { useQuery } from '@tanstack/react-query';

export const useReadPrompt = (assetId) => {
  return useQuery({
    queryKey: ['prompt', assetId],
    queryFn: () => fetchPrompt(assetId),
    enabled: !!assetId,
    staleTime: 60000, // 1 minute
  });
};
```

2. **Debounce search inputs** to avoid excessive API calls
3. **Implement pagination** for listing multiple prompts

### Error Handling

```javascript
const ERROR_MESSAGES = {
  'overspend': 'Insufficient ALGO balance. Please add funds to your wallet.',
  'rejected': 'Transaction was rejected by user.',
  'timeout': 'Transaction timed out. Please try again.',
};

const getErrorMessage = (error) => {
  const errorStr = error.toString().toLowerCase();

  for (const [key, message] of Object.entries(ERROR_MESSAGES)) {
    if (errorStr.includes(key)) {
      return message;
    }
  }

  return 'An unexpected error occurred. Please try again.';
};
```

---

## Testing

### Local Testing

1. Connect to Algorand TestNet
2. Use TestNet ALGO from: https://bank.testnet.algorand.network/
3. Test both read and write operations
4. Verify transactions on explorer

### Example Test Flow

```javascript
// Test reading a prompt
const testRead = async () => {
  const prompt = await readPrompt(123456);
  console.log('Read prompt:', prompt);
};

// Test writing a prompt
const testWrite = async () => {
  const result = await storePrompt(123456, 'Test prompt');
  console.log('Write result:', result);
};
```

---

## Deployment

### Environment Variables

Create `.env`:

```env
REACT_APP_ALGORAND_NETWORK=testnet
REACT_APP_APP_ID=748019417
REACT_APP_ALGOD_SERVER=https://testnet-api.algonode.cloud
```

### Build for Production

```bash
npm run build
# or
yarn build
```

### Deploy

Deploy to Vercel, Netlify, or any static hosting:

```bash
# Vercel
vercel deploy

# Netlify
netlify deploy --prod
```

---

## Additional Resources

- [Algorand SDK Documentation](https://developer.algorand.org/docs/sdks/javascript/)
- [Pera Wallet Connect](https://github.com/perawallet/connect)
- [Defly Wallet Connect](https://github.com/blockshake/defly-connect)
- [AlgoKit Utils](https://github.com/algorandfoundation/algokit-utils-ts)

---

## Troubleshooting

### Common Issues

1. **"Transaction rejected"**
   - User denied transaction in wallet
   - Check wallet is connected to correct network

2. **"Insufficient balance"**
   - User needs more ALGO for transaction fees
   - Direct to TestNet dispenser

3. **"Invalid application call"**
   - Check App ID is correct
   - Verify contract ABI matches deployed contract

4. **"Network error"**
   - Check Algod endpoint is accessible
   - Verify network configuration (testnet vs mainnet)

### Debug Mode

Add console logging:

```javascript
const DEBUG = process.env.NODE_ENV === 'development';

if (DEBUG) {
  console.log('Transaction params:', params);
  console.log('Signed transaction:', signedTxn);
}
```

---

## Next Steps

1. Implement box storage for multiple prompts per asset
2. Add NFT ownership verification
3. Implement batch operations for multiple prompts
4. Add image preview for NFTs
5. Create admin panel for contract management

---

**Happy Building!** 🚀

For questions or issues, refer to the main documentation or contract source code.