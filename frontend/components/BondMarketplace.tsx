'use client';
import useSWR from 'swr';
import { useState } from 'react';
import { api, Bond } from '../lib/api';
import { useWallet } from '../lib/useWallet';
import { invokeContract, toAddress, toI128, toU64 } from '../lib/contract';


export default function BondMarketplace() {
  const { data: bonds, error } = useSWR('bonds', api.bonds);
  const { address, connect, sign } = useWallet();
  const [buying, setBuying] = useState<number | null>(null);
  const [amount, setAmount] = useState('1');

  if (error) return <p className="text-muted">Failed to load bonds.</p>;
  if (!bonds) return <p className="text-muted">Loading…</p>;

  const available = bonds.filter((b) => !b.redeemed && BigInt(b.remaining) > 0n);

  async function purchase(bond: Bond) {
    if (!address) { await connect(); return; }
    setBuying(bond.id);
    try {
      await invokeContract(
        'purchase_bond',
        [toU64(BigInt(bond.bondId)), toAddress(address), toI128(BigInt(amount))],
        address,
        sign,
      );
      alert('Purchase submitted!');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBuying(null);
    }
  }

  return (
    <div className="grid">
      {available.map((bond) => (
        <div key={bond.id} className="card">
          <div className="flex justify-between">
            <h2>Bond #{bond.bondId}</h2>
            <span className="badge badge-blue">{bond.couponRate / 100}% coupon</span>
          </div>
          <p className="text-muted mt-1">Issuer: {bond.issuer.slice(0, 8)}…</p>
          <p className="mt-1">
            Face value: <strong>{(Number(bond.faceValue) / 1e7).toFixed(2)} XLM</strong>
          </p>
          <p>
            Available: {bond.remaining} / {bond.supply}
          </p>
          <p>Matures: {new Date(bond.maturityDate).toLocaleDateString()}</p>
          <div className="flex mt-2">
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: 80 }}
            />
            <button onClick={() => purchase(bond)} disabled={buying === bond.id}>
              {buying === bond.id ? 'Buying…' : 'Buy'}
            </button>
          </div>
        </div>
      ))}
      {available.length === 0 && <p className="text-muted">No bonds available.</p>}
    </div>
  );
}
