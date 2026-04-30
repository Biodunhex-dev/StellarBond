'use client';
import useSWR from 'swr';
import { useState } from 'react';
import { api, PortfolioItem } from '../lib/api';
import { useWallet } from '../lib/useWallet';
import { invokeContract, toAddress, toU64 } from '../lib/contract';


export default function RedeemDashboard() {
  const { address, connect, sign } = useWallet();
  const { data, mutate } = useSWR(address ? `portfolio-${address}` : null, () =>
    api.portfolio(address!),
  );
  const [redeeming, setRedeeming] = useState<number | null>(null);

  if (!address)
    return <button onClick={connect}>Connect Wallet</button>;
  if (!data) return <p className="text-muted">Loading…</p>;

  const matured = data.filter(
    (item) => new Date(item.bond.maturityDate) <= new Date() && !item.bond.redeemed,
  );

  async function redeem(item: PortfolioItem) {
    setRedeeming(item.id);
    try {
      await invokeContract(
        'redeem_bond',
        [toU64(BigInt(item.bond.bondId)), toAddress(address!)],
        address!,
        sign,
      );
      alert('Redemption submitted!');
      mutate();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setRedeeming(null);
    }
  }

  return (
    <>
      {matured.length === 0 && (
        <p className="text-muted">No matured bonds available for redemption.</p>
      )}
      <div className="grid">
        {matured.map((item) => (
          <div key={item.id} className="card">
            <div className="flex justify-between">
              <h2>Bond #{item.bond.bondId}</h2>
              <span className="badge badge-green">Matured</span>
            </div>
            <p className="mt-1">Holdings: {item.amount} units</p>
            <p>
              Payout:{' '}
              <strong>
                {((Number(item.amount) * Number(item.bond.faceValue)) / 1e7).toFixed(2)} XLM
              </strong>
            </p>
            <button
              className="mt-2"
              onClick={() => redeem(item)}
              disabled={redeeming === item.id}
            >
              {redeeming === item.id ? 'Redeeming…' : 'Redeem'}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
