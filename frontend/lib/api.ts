const BASE = process.env.NEXT_PUBLIC_API_URL;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  bonds: () => get<Bond[]>('/bonds'),
  bond: (id: number) => get<Bond>(`/bonds/${id}`),
  holdings: (id: number) => get<Holding[]>(`/bonds/${id}/holdings`),
  coupons: (id: number) => get<Coupon[]>(`/bonds/${id}/coupons`),
  portfolio: (address: string) => get<PortfolioItem[]>(`/bonds/portfolio/${address}`),
};

export interface Bond {
  id: number;
  bondId: string;
  issuer: string;
  faceValue: string;
  couponRate: number;
  maturityDate: string;
  supply: string;
  remaining: string;
  tokenAddress: string;
  redeemed: boolean;
  createdAt: string;
}

export interface Holding {
  id: number;
  bondId: number;
  holder: string;
  amount: string;
}

export interface Coupon {
  id: number;
  bondId: number;
  paidAt: string;
  txHash: string;
}

export interface PortfolioItem extends Holding {
  bond: Bond;
}
