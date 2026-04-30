'use client';
import Link from 'next/link';
import { useWallet } from '../lib/useWallet';


export default function Nav() {
  const { address, connect } = useWallet();
  return (
    <nav>
      <strong>⭐ StellarBond</strong>
      <Link href="/">Marketplace</Link>
      <Link href="/issue">Issue Bond</Link>
      <Link href="/portfolio">Portfolio</Link>
      <Link href="/redeem">Redeem</Link>
      <button onClick={connect} style={{ marginLeft: 'auto' }}>
        {address ? `${address.slice(0, 6)}…${address.slice(-4)}` : 'Connect Wallet'}
      </button>
    </nav>
  );
}
