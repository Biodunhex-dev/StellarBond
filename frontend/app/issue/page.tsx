import Nav from '../../components/Nav';
import IssueWizard from '../../components/IssueWizard';

export default function IssuePage() {
  return (
    <>
      <Nav />
      <main className="container" style={{ paddingTop: '2rem', maxWidth: 560 }}>
        <h1>Issue a Bond</h1>
        <IssueWizard />
      </main>
    </>
  );
}
