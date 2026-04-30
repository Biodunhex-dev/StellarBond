'use client';
import useSWR from 'swr';
import { api, PortfolioItem } from '../lib/api';
import { useWallet } from '../lib/useWallet';


export default function Portfolio() {
  const { address, connect } = useWallet();
  const { data, error } = useSWR(address ? `portfolio-${address}` : null, () =>
    api.portfolio(address!),
  );

  if (!address)
    return <button onClick={connect}>Connect Wallet to view portfolio</button>;
  if (error) return <p className="text-muted">Failed to load portfolio.</p>;
  if (!data) return <p className="text-muted">Loading…</p>;

  const totalValue = data.reduce(
    (sum, item) => sum + Number(item.amount) * Number(item.bond.faceValue),
    0,
  );

  return (
    <>
      <div className="card flex justify-between">
        <span>Total Portfolio Value</span>
        <strong>{(totalValue / 1e7).toFixed(2)} XLM</strong>
      </div>
      <div className="grid">
        {data.map((item) => (
          <HoldingCard key={item.id} item={item} />
        ))}
        {data.length === 0 && <p className="text-muted">No holdings yet.</p>}
      </div>
    </>
  );
}

function HoldingCard({ item }: { item: PortfolioItem }) {
  const { data: coupons } = useSWR(`coupons-${item.bond.id}`, () =>
    api.coupons(item.bond.id),
  );
  const value = (Number(item.amount) * Number(item.bond.faceValue)) / 1e7;
  const matured = new Date(item.bond.maturityDate) <= new Date();

  return (
    <div className="card">
      <div className="flex justify-between">
        <h2>Bond #{item.bond.bondId}</h2>
        <span className={`badge ${matured ? 'badge-green' : 'badge-blue'}`}>
          {matured ? 'Matured' : 'Active'}
        </span>
      </div>
      <p className="mt-1">Holdings: {item.amount} units</p>
      <p>Value: {value.toFixed(2)} XLM</p>
      <p>Coupon: {item.bond.couponRate / 100}%</p>
      <p>Matures: {new Date(item.bond.maturityDate).toLocaleDateString()}</p>
      <p className="text-muted mt-1">Coupon payments: {coupons?.length ?? '…'}</p>
    </div>
  );
}
