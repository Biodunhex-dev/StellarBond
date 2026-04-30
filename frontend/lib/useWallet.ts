'use client';
import { useState, useCallback } from 'react';
import {
  getPublicKey,
  isConnected,
  signTransaction,
} from '@stellar/freighter-api';

export function useWallet() {
  const [address, setAddress] = useState<string | null>(null);

  const connect = useCallback(async () => {
    if (!(await isConnected())) {
      alert('Please install the Freighter wallet extension.');
      return;
    }
    const key = await getPublicKey();
    setAddress(key);
  }, []);

  const sign = useCallback(
    (xdr: string) =>
      signTransaction(xdr, {
        network: process.env.NEXT_PUBLIC_NETWORK === 'mainnet' ? 'PUBLIC' : 'TESTNET',
      }),
    [],
  );

  return { address, connect, sign };
}
