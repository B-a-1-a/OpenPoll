import { useParams } from 'react-router-dom';
import './AuditPage.css';

function AuditPage() {
  const { pollAddress } = useParams();

  // Placeholder for Phase 3
  return (
    <div className="audit-page">
      <h1>Audit Page</h1>
      <p>Poll: {pollAddress}</p>
      <div className="alert alert-info">
        Audit page will be implemented in Phase 3
      </div>
    </div>
  );
}

export default AuditPage;

