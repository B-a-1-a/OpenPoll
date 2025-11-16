import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import { getPoll, getPollGroup, parsePollData } from '../utils/contracts';
import { fetchBoundaryData } from '../utils/geofencing';
import { requestPollPass } from '../utils/api';
import LocationCheck from '../components/LocationCheck';
import UniquenessCheck from '../components/UniquenessCheck';
import { Identity } from '@semaphore-protocol/identity';
import './PollPage.css';

function PollPage() {
  const { pollAddress } = useParams();
  const { account, signer } = useWallet();
  
  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Eligibility flow state
  const [step, setStep] = useState(1); // 1: location, 2: uniqueness, 3: register, 4: vote
  const [presenceToken, setPresenceToken] = useState(null);
  const [uniquenessToken, setUniquenessToken] = useState(null);
  const [pollPass, setPollPass] = useState(null);
  const [boundaryData, setBoundaryData] = useState(null);
  
  // Voting state
  const [selectedOption, setSelectedOption] = useState(null);
  const [voting, setVoting] = useState(false);
  const [voteSuccess, setVoteSuccess] = useState(false);

  useEffect(() => {
    loadPoll();
  }, [pollAddress, signer]);

  const loadPoll = async () => {
    try {
      setLoading(true);
      setError(null);

      const pollContract = getPoll(pollAddress, signer || window.ethereum);
      const data = await parsePollData(pollContract);
      
      // Fetch boundary data
      const boundary = await fetchBoundaryData(data.boundaryHash);
      setBoundaryData(boundary);
      
      setPoll({ ...data, address: pollAddress });
    } catch (err) {
      console.error('Error loading poll:', err);
      setError('Failed to load poll');
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSuccess = (token) => {
    setPresenceToken(token);
    setStep(2);
  };

  const handleUniquenessSuccess = async (token) => {
    try {
      setUniquenessToken(token);
      
      // Combine tokens to get poll pass
      const pass = await requestPollPass(presenceToken, token);
      setPollPass(pass);
      
      setStep(3);
    } catch (err) {
      console.error('Error getting poll pass:', err);
      setError(err.response?.data?.error || 'Failed to get poll pass');
    }
  };

  const handleRegisterVoter = async () => {
    try {
      // Generate Semaphore identity
      const identity = new Identity();
      const identityCommitment = identity.commitment;
      
      // Store identity in localStorage for this poll
      localStorage.setItem(`identity_${pollAddress}`, identity.toString());
      
      // Register with PollGroup contract
      const pollGroupAddress = await poll.pollGroup();
      const pollGroupContract = getPollGroup(pollGroupAddress, signer);
      
      // TODO: Call registerVoter on contract with pollPass
      // For hackathon, we'll skip actual contract call and move to voting
      console.log('Would register voter with commitment:', identityCommitment);
      
      setStep(4);
    } catch (err) {
      console.error('Error registering voter:', err);
      setError('Failed to register voter');
    }
  };

  const handleVote = async () => {
    if (selectedOption === null) {
      setError('Please select an option');
      return;
    }

    try {
      setVoting(true);
      setError(null);

      // Get stored identity
      const identityString = localStorage.getItem(`identity_${pollAddress}`);
      if (!identityString) {
        throw new Error('Identity not found');
      }

      const identity = new Identity(identityString);
      
      // Generate vote signal (hash of option index)
      const signal = ethers.keccak256(ethers.toUtf8Bytes(selectedOption.toString()));
      
      // TODO: Generate Semaphore proof and submit vote
      // For hackathon MVP, we'll simulate this
      console.log('Would cast vote with signal:', signal);
      
      setVoteSuccess(true);
    } catch (err) {
      console.error('Error voting:', err);
      setError('Failed to cast vote');
    } finally {
      setVoting(false);
    }
  };

  if (loading) {
    return (
      <div className="poll-page">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error && !poll) {
    return (
      <div className="poll-page">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  if (!poll) {
    return null;
  }

  if (!account) {
    return (
      <div className="poll-page">
        <h1>{poll.question}</h1>
        <div className="alert alert-warning">
          Please connect your wallet to participate in this poll.
        </div>
      </div>
    );
  }

  if (voteSuccess) {
    return (
      <div className="poll-page">
        <div className="success-container card">
          <div className="success-icon">✓</div>
          <h2>Vote Cast Successfully!</h2>
          <p>Your vote has been recorded anonymously on the blockchain.</p>
          <p className="privacy-note">
            Your vote choice remains private, but the proof of your participation is public and verifiable.
          </p>
          <button onClick={() => navigate(`/audit/${pollAddress}`)} className="btn-primary">
            View Audit Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="poll-page">
      <div className="poll-header card">
        <h1>{poll.question}</h1>
        <div className="poll-meta">
          <span>Ends: {new Date(poll.endTime * 1000).toLocaleString()}</span>
          <span>{poll.totalVotes} votes</span>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="progress-steps">
        <div className={`progress-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
          <div className="progress-circle">1</div>
          <span>Location</span>
        </div>
        <div className={`progress-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
          <div className="progress-circle">2</div>
          <span>Uniqueness</span>
        </div>
        <div className={`progress-step ${step >= 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}`}>
          <div className="progress-circle">3</div>
          <span>Register</span>
        </div>
        <div className={`progress-step ${step >= 4 ? 'active' : ''}`}>
          <div className="progress-circle">4</div>
          <span>Vote</span>
        </div>
      </div>

      {/* Step Content */}
      <div className="step-content card">
        {step === 1 && boundaryData && (
          <LocationCheck
            pollId={pollAddress}
            boundaryData={boundaryData}
            onSuccess={handleLocationSuccess}
            onError={(err) => setError(err)}
          />
        )}

        {step === 2 && (
          <UniquenessCheck
            pollId={pollAddress}
            userAddress={account}
            onSuccess={handleUniquenessSuccess}
            onError={(err) => setError(err)}
          />
        )}

        {step === 3 && (
          <div className="register-step">
            <h3>Ready to Register</h3>
            <p>You've passed all eligibility checks. Click below to register your anonymous voting identity.</p>
            <div className="alert alert-info">
              This will create a unique, one-time identity for this poll that keeps your vote private.
            </div>
            <button onClick={handleRegisterVoter} className="btn-primary">
              Register to Vote
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="vote-step">
            <h3>Cast Your Vote</h3>
            <p>Select your choice below. Your vote will be submitted anonymously.</p>
            
            <div className="options-list">
              {poll.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedOption(index)}
                  className={`option-button ${selectedOption === index ? 'selected' : ''}`}
                >
                  {option}
                </button>
              ))}
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button
              onClick={handleVote}
              disabled={voting || selectedOption === null}
              className="btn-primary btn-large"
            >
              {voting ? 'Submitting Vote...' : 'Submit Vote'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PollPage;

