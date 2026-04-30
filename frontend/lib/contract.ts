import {
  Contract,
  Networks,
  SorobanRpc,
  TransactionBuilder,
  BASE_FEE,
  nativeToScVal,
  Address,
  xdr,
} from 'stellar-sdk';

const NETWORK = process.env.NEXT_PUBLIC_NETWORK === 'mainnet' ? Networks.PUBLIC : Networks.TESTNET;
const RPC_URL =
  process.env.NEXT_PUBLIC_NETWORK === 'mainnet'
    ? 'https://soroban-rpc.stellar.org'
    : 'https://soroban-testnet.stellar.org';

export const rpc = new SorobanRpc.Server(RPC_URL);
export const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID!;

export async function invokeContract(
  method: string,
  args: xdr.ScVal[],
  signerAddress: string,
  signTx: (xdr: string) => Promise<string>,
) {
  const account = await rpc.getAccount(signerAddress);
  const contract = new Contract(CONTRACT_ID);
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();

  const prepared = await rpc.prepareTransaction(tx);
  const signed = await signTx(prepared.toXDR());
  const result = await rpc.sendTransaction(
    TransactionBuilder.fromXDR(signed, NETWORK),
  );
  return result;
}

export const toAddress = (addr: string) =>
  nativeToScVal(Address.fromString(addr), { type: 'address' });
export const toI128 = (n: bigint) => nativeToScVal(n, { type: 'i128' });
export const toU32 = (n: number) => nativeToScVal(n, { type: 'u32' });
export const toU64 = (n: bigint) => nativeToScVal(n, { type: 'u64' });
