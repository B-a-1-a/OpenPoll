import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import { getPoll, getPollGroup, parsePollData, loadDeploymentAddresses } from '../utils/contracts';
import { fetchBoundaryData } from '../utils/geofencing';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';
import './AuditPage.css';

const TALLYING_SERVICE_URL = 'http://localhost:3002';

function AuditPage() {
  const { pollAddress } = useParams();
  
  const [poll, setPoll] = useState(null);
  const [pollGroup, setPollGroup] = useState(null);
  const [boundaryData, setBoundaryData] = useState(null);
  const [tally, setTally] = useState(null);
  const [events, setEvents] = useState([]);
  const [passes, setPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAuditData();
  }, [pollAddress]);

  const loadAuditData = async () => {
    try {
      setLoading(true);
      setError(null);

      const provider = new ethers.JsonRpcProvider('http://localhost:8545');
      
      // Load poll data
      const pollContract = getPoll(pollAddress, provider);
      const pollData = await parsePollData(pollContract);
      
      // Get poll group address
      const groupAddress = await pollContract.pollGroup();
      const groupContract = getPollGroup(groupAddress, provider);
      
      // Get Merkle root
      const merkleRoot = await groupContract.getMerkleRoot();
      
      setPoll({ ...pollData, address: pollAddress });
      setPollGroup({
        address: groupAddress,
        merkleRoot: merkleRoot.toString()
      });

      // Load boundary data
      const boundary = await fetchBoundaryData(pollData.boundaryHash);
      setBoundaryData(boundary);

      // Load tally from tallying service
      try {
        const tallyResponse = await axios.get(`${TALLYING_SERVICE_URL}/tally/${pollAddress}`);
        setTally(tallyResponse.data.tally);
      } catch (err) {
        console.warn('Tallying service not available:', err);
      }

      // Load vote events
      try {
        const eventsResponse = await axios.get(`${TALLYING_SERVICE_URL}/events/${pollAddress}`);
        setEvents(eventsResponse.data.events || []);
      } catch (err) {
        console.warn('Could not load events:', err);
      }

      // Load poll passes (mock for demo)
      // In production, this would query the verification service
      setPasses([
        { passId: 'pass-001', issuedAt: Date.now() - 3600000, usedAt: Date.now() - 3500000 },
        { passId: 'pass-002', issuedAt: Date.now() - 7200000, usedAt: Date.now() - 7100000 },
      ]);

    } catch (err) {
      console.error('Error loading audit data:', err);
      setError('Failed to load audit data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const downloadAuditPackage = () => {
    const auditData = {
      poll: {
        address: poll.address,
        question: poll.question,
        options: poll.options,
        startTime: poll.startTime,
        endTime: poll.endTime,
        boundaryHash: poll.boundaryHash,
        totalVotes: poll.totalVotes
      },
      pollGroup: {
        address: pollGroup.address,
        merkleRoot: pollGroup.merkleRoot
      },
      tally: tally,
      events: events,
      passes: passes,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(auditData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poll-audit-${pollAddress}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="audit-page">
        <h1>Poll Audit</h1>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !poll) {
    return (
      <div className="audit-page">
        <h1>Poll Audit</h1>
        <div className="alert alert-error">{error || 'Poll not found'}</div>
        <Link to="/" className="btn-primary">Back to Polls</Link>
      </div>
    );
  }

  return (
    <div className="audit-page">
      <div className="audit-header">
        <h1>Poll Audit & Transparency</h1>
        <button onClick={downloadAuditPackage} className="btn-primary">
          Download Audit Package
        </button>
      </div>

      {/* Poll Configuration */}
      <section className="audit-section card">
        <h2>Poll Configuration</h2>
        <div className="audit-grid">
          <div className="audit-item">
            <label>Question:</label>
            <div>{poll.question}</div>
          </div>
          <div className="audit-item">
            <label>Options:</label>
            <ul>
              {poll.options.map((option, index) => (
                <li key={index}>{option}</li>
              ))}
            </ul>
          </div>
          <div className="audit-item">
            <label>Start Time:</label>
            <div>{formatDate(poll.startTime)}</div>
          </div>
          <div className="audit-item">
            <label>End Time:</label>
            <div>{formatDate(poll.endTime)}</div>
          </div>
          <div className="audit-item">
            <label>Total Votes:</label>
            <div className="highlight">{poll.totalVotes}</div>
          </div>
        </div>
      </section>

      {/* Smart Contract Addresses */}
      <section className="audit-section card">
        <h2>Smart Contracts</h2>
        <div className="audit-grid">
          <div className="audit-item">
            <label>Poll Contract:</label>
            <code className="address">{poll.address}</code>
          </div>
          <div className="audit-item">
            <label>Poll Group Contract:</label>
            <code className="address">{pollGroup.address}</code>
          </div>
          <div className="audit-item">
            <label>Merkle Root:</label>
            <code className="merkle-root">{pollGroup.merkleRoot}</code>
          </div>
        </div>
      </section>

      {/* Location Boundary */}
      <section className="audit-section card">
        <h2>Location Boundary</h2>
        <div className="audit-item">
          <label>Boundary Data Hash (IPFS):</label>
          <code>{poll.boundaryHash}</code>
        </div>
        {boundaryData && (
          <div className="map-container">
            <MapContainer
              center={[37.7749, -122.4194]}
              zoom={11}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <GeoJSON data={boundaryData} />
            </MapContainer>
          </div>
        )}
      </section>

      {/* Tally Results */}
      {tally && (
        <section className="audit-section card">
          <h2>Tally Results</h2>
          <div className="tally-grid">
            {poll.options.map((option, index) => (
              <div key={index} className="tally-item">
                <div className="tally-option">{option}</div>
                <div className="tally-count">{tally.results[index] || 0} votes</div>
                <div className="tally-percentage">
                  {tally.totalVotes > 0 
                    ? `${Math.round((tally.results[index] / tally.totalVotes) * 100)}%`
                    : '0%'
                  }
                </div>
              </div>
            ))}
          </div>
          <div className="tally-meta">
            Last updated: {formatTimestamp(tally.lastUpdated * 1000)}
          </div>
        </section>
      )}

      {/* Vote Events */}
      <section className="audit-section card">
        <h2>Vote Events ({events.length})</h2>
        <div className="events-list">
          {events.length === 0 ? (
            <p className="empty-message">No votes cast yet</p>
          ) : (
            <table className="events-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Nullifier Hash</th>
                  <th>Transaction</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 10).map((event, index) => (
                  <tr key={index}>
                    <td>{formatTimestamp(event.timestamp * 1000)}</td>
                    <td><code className="short-hash">{event.nullifier_hash.slice(0, 16)}...</code></td>
                    <td>
                      <a 
                        href={`http://localhost:8545/tx/${event.transaction_hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tx-link"
                      >
                        {event.transaction_hash.slice(0, 10)}...
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Poll Passes */}
      <section className="audit-section card">
        <h2>Anonymized Poll Passes</h2>
        <p className="section-description">
          These passes prove that voters met eligibility requirements without revealing their identity.
        </p>
        <div className="passes-list">
          {passes.map((pass, index) => (
            <div key={index} className="pass-item">
              <div><strong>Pass ID:</strong> <code>{pass.passId}</code></div>
              <div><strong>Issued:</strong> {formatTimestamp(pass.issuedAt)}</div>
              <div><strong>Used:</strong> {formatTimestamp(pass.usedAt)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* What's Auditable */}
      <section className="audit-section card info-section">
        <h2>What Can Be Verified</h2>
        <div className="verification-checklist">
          <div className="check-item">
            <span className="check-icon">✓</span>
            <span>Each vote came from a valid Semaphore proof (cryptographically verified on-chain)</span>
          </div>
          <div className="check-item">
            <span className="check-icon">✓</span>
            <span>Each voter had a valid poll pass (timestamps show they passed presence check within poll window)</span>
          </div>
          <div className="check-item">
            <span className="check-icon">✓</span>
            <span>No pass was used twice (enforced by smart contract)</span>
          </div>
          <div className="check-item">
            <span className="check-icon">✓</span>
            <span>The tally matches the emitted events (can be independently re-computed)</span>
          </div>
        </div>

        <h3>What Remains Private</h3>
        <div className="privacy-checklist">
          <div className="privacy-item">
            <span className="privacy-icon">🔒</span>
            <span>Who voted for what</span>
          </div>
          <div className="privacy-item">
            <span className="privacy-icon">🔒</span>
            <span>Exact locations of voters</span>
          </div>
          <div className="privacy-item">
            <span className="privacy-icon">🔒</span>
            <span>Links between votes in different polls</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AuditPage;
