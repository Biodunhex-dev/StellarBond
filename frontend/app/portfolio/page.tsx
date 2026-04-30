import Nav from '../../components/Nav';
import Portfolio from '../../components/Portfolio';

export default function PortfolioPage() {
  return (
    <>
      <Nav />
      <main className="container" style={{ paddingTop: '2rem' }}>
        <h1>My Portfolio</h1>
        <Portfolio />
      </main>
    </>
  );
}
