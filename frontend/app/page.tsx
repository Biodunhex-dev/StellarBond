import Nav from '../components/Nav';
import BondMarketplace from '../components/BondMarketplace';

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container" style={{ paddingTop: '2rem' }}>
        <h1>Bond Marketplace</h1>
        <BondMarketplace />
      </main>
    </>
  );
}
