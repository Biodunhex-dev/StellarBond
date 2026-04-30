import Nav from '../../components/Nav';
import RedeemDashboard from '../../components/RedeemDashboard';

export default function RedeemPage() {
  return (
    <>
      <Nav />
      <main className="container" style={{ paddingTop: '2rem' }}>
        <h1>Redemption Dashboard</h1>
        <RedeemDashboard />
      </main>
    </>
  );
}
