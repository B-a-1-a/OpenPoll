import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import { loadDeploymentAddresses, getPollFactory, getPoll, parsePollData } from '../utils/contracts';
import './HomePage.css';

function HomePage() {
  const { provider } = useWallet();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadPolls();
  }, [provider]);

  const loadPolls = async () => {
    try {
      setLoading(true);
      setError(null);

      const addresses = await loadDeploymentAddresses();
      
      // Use a default provider if wallet not connected
      const ethProvider = provider || new ethers.JsonRpcProvider('http://localhost:8545');
      
      const factory = getPollFactory(addresses.PollFactory, ethProvider);
      const pollAddresses = await factory.getAllPolls();

      const pollsData = await Promise.all(
        pollAddresses.map(async (address) => {
          const pollContract = getPoll(address, ethProvider);
          const data = await parsePollData(pollContract);
          return {
            address,
            ...data
          };
        })
      );

      setPolls(pollsData);
    } catch (err) {
      console.error('Error loading polls:', err);
      setError('Failed to load polls. Make sure the local blockchain is running.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (poll) => {
    const now = Math.floor(Date.now() / 1000);
    if (poll.isFinalized) {
      return <span className="badge badge-closed">Closed</span>;
    }
    if (now < poll.startTime) {
      return <span className="badge badge-upcoming">Upcoming</span>;
    }
    if (now >= poll.startTime && now <= poll.endTime) {
      return <span className="badge badge-active">Active</span>;
    }
    return <span className="badge badge-closed">Ended</span>;
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  if (loading) {
    return (
      <div>
        <h1>Active Polls</h1>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <h1>Active Polls</h1>
        <div className="alert alert-error">{error}</div>
        <button onClick={loadPolls} className="btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="home-page">
      <div className="page-header">
        <h1>Active Polls</h1>
        <Link to="/create" className="btn-primary">Create New Poll</Link>
      </div>

      {polls.length === 0 ? (
        <div className="empty-state card">
          <h2>No polls yet</h2>
          <p>Be the first to create a poll!</p>
          <Link to="/create" className="btn-primary">Create Poll</Link>
        </div>
      ) : (
        <div className="poll-grid">
          {polls.map((poll) => (
            <Link 
              key={poll.address} 
              to={`/poll/${poll.address}`} 
              className="poll-card card"
            >
              <div className="poll-card-header">
                <h3>{poll.question}</h3>
                {getStatusBadge(poll)}
              </div>
              <div className="poll-card-body">
                <p className="poll-options">{poll.options.length} options</p>
                <p className="poll-votes">{poll.totalVotes} votes</p>
                <p className="poll-date">
                  Ends: {formatDate(poll.endTime)}
                </p>
              </div>
              <div className="poll-card-footer">
                <span className="view-link">View Poll →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;

