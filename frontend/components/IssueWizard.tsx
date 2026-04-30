'use client';
import { useState } from 'react';
import { useWallet } from '../lib/useWallet';
import { invokeContract, toAddress, toI128, toU32, toU64 } from '../lib/contract';


const STEPS = ['Details', 'Terms', 'Review'];

interface Form {
  faceValue: string;
  couponRate: string;
  maturityDate: string;
  supply: string;
  tokenAddress: string;
}

const EMPTY: Form = { faceValue: '', couponRate: '', maturityDate: '', supply: '', tokenAddress: '' };

export default function IssueWizard() {
  const { address, connect, sign } = useWallet();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [txResult, setTxResult] = useState<string | null>(null);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit() {
    if (!address) { await connect(); return; }
    setSubmitting(true);
    try {
      const maturityTs = BigInt(Math.floor(new Date(form.maturityDate).getTime() / 1000));
      const result = await invokeContract(
        'issue_bond',
        [
          toAddress(address),
          toI128(BigInt(Math.round(parseFloat(form.faceValue) * 1e7))),
          toU32(Math.round(parseFloat(form.couponRate) * 100)),
          toU64(maturityTs),
          toI128(BigInt(form.supply)),
          toAddress(form.tokenAddress),
        ],
        address,
        sign,
      );
      setTxResult(result.hash);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (txResult) {
    return (
      <div className="card">
        <h2>Bond Issued! 🎉</h2>
        <p className="text-muted mt-1">Transaction: {txResult}</p>
        <button className="mt-2" onClick={() => { setForm(EMPTY); setStep(0); setTxResult(null); }}>
          Issue Another
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex mt-1" style={{ marginBottom: '1.5rem' }}>
        {STEPS.map((s, i) => (
          <span key={s} style={{ color: i === step ? '#38bdf8' : '#64748b', fontWeight: i === step ? 700 : 400 }}>
            {i + 1}. {s}{i < STEPS.length - 1 ? ' →' : ''}
          </span>
        ))}
      </div>

      {step === 0 && (
        <>
          <label>Face Value (XLM)</label>
          <input type="number" placeholder="1000" value={form.faceValue} onChange={set('faceValue')} />
          <label>Supply (units)</label>
          <input type="number" placeholder="100" value={form.supply} onChange={set('supply')} />
        </>
      )}

      {step === 1 && (
        <>
          <label>Coupon Rate (%)</label>
          <input type="number" placeholder="5.00" step="0.01" value={form.couponRate} onChange={set('couponRate')} />
          <label>Maturity Date</label>
          <input type="date" value={form.maturityDate} onChange={set('maturityDate')} />
          <label>Token Contract Address</label>
          <input type="text" placeholder="C..." value={form.tokenAddress} onChange={set('tokenAddress')} />
        </>
      )}

      {step === 2 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {[
              ['Face Value', `${form.faceValue} XLM`],
              ['Supply', form.supply],
              ['Coupon Rate', `${form.couponRate}%`],
              ['Maturity', form.maturityDate],
              ['Token', form.tokenAddress],
            ].map(([k, v]) => (
              <tr key={k}>
                <td className="text-muted" style={{ padding: '0.3rem 0' }}>{k}</td>
                <td style={{ textAlign: 'right' }}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="flex mt-2 justify-between">
        {step > 0 && <button onClick={() => setStep((s) => s - 1)}>Back</button>}
        {step < 2 && <button onClick={() => setStep((s) => s + 1)} style={{ marginLeft: 'auto' }}>Next</button>}
        {step === 2 && (
          <button onClick={submit} disabled={submitting} style={{ marginLeft: 'auto' }}>
            {submitting ? 'Submitting…' : 'Issue Bond'}
          </button>
        )}
      </div>
    </div>
  );
}
