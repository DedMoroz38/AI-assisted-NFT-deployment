import {
  NetworkId,
  WalletId,
  WalletManager,
  NetworkConfigBuilder,
} from '@txnlab/use-wallet-react';

const networks = new NetworkConfigBuilder()
  .testnet({
    algod: {
      baseServer: 'https://testnet-api.algonode.cloud',
      port: '',
      token: ''
    }
  })
  .build()

// Configure the wallets you want to use
export const walletManager = new WalletManager({
  wallets: [
    WalletId.PERA,
    WalletId.DEFLY,
    WalletId.LUTE,
  ],
  defaultNetwork: NetworkId.TESTNET,
  networks,
  options: {
    resetNetwork: true,
    debug: true,
  },
});

