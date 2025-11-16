import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import { loadDeploymentAddresses, getPollFactory } from '../utils/contracts';
import './CreatePollPage.css';

function CreatePollPage() {
  const { signer, account } = useWallet();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    question: '',
    options: ['', ''],
    startTime: '',
    endTime: '',
    boundaryHash: 'QmSampleBoundaryHash' // Mock IPFS hash for hackathon
  });
  
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  const handleAddOption = () => {
    setFormData({
      ...formData,
      options: [...formData.options, '']
    });
  };

  const handleRemoveOption = (index) => {
    if (formData.options.length > 2) {
      setFormData({
        ...formData,
        options: formData.options.filter((_, i) => i !== index)
      });
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData({ ...formData, options: newOptions });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!account) {
      setError('Please connect your wallet first');
      return;
    }

    try {
      setCreating(true);
      setError(null);

      // Validate
      if (!formData.question.trim()) {
        throw new Error('Question is required');
      }
      
      const validOptions = formData.options.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        throw new Error('At least 2 options are required');
      }

      // Convert times to timestamps
      const startTimestamp = Math.floor(new Date(formData.startTime).getTime() / 1000);
      const endTimestamp = Math.floor(new Date(formData.endTime).getTime() / 1000);

      if (startTimestamp >= endTimestamp) {
        throw new Error('End time must be after start time');
      }

      // Load factory contract
      const addresses = await loadDeploymentAddresses();
      const factory = getPollFactory(addresses.PollFactory, signer);

      // Create poll
      const tx = await factory.createPoll(
        formData.question,
        validOptions,
        startTimestamp,
        endTimestamp,
        formData.boundaryHash
      );

      console.log('Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Poll created:', receipt);

      // Extract poll address from events
      // In production, parse the event properly
      // For now, navigate to home
      navigate('/');

    } catch (err) {
      console.error('Error creating poll:', err);
      setError(err.message || 'Failed to create poll');
    } finally {
      setCreating(false);
    }
  };

  if (!account) {
    return (
      <div className="create-poll-page">
        <h1>Create Poll</h1>
        <div className="alert alert-warning">
          Please connect your wallet to create a poll.
        </div>
      </div>
    );
  }

  return (
    <div className="create-poll-page">
      <h1>Create New Poll</h1>
      
      <form onSubmit={handleSubmit} className="create-poll-form card">
        <div className="form-group">
          <label htmlFor="question">Poll Question *</label>
          <input
            id="question"
            type="text"
            value={formData.question}
            onChange={(e) => setFormData({ ...formData, question: e.target.value })}
            placeholder="e.g., Should the city extend public transit hours?"
            required
          />
        </div>

        <div className="form-group">
          <label>Options *</label>
          {formData.options.map((option, index) => (
            <div key={index} className="option-input">
              <input
                type="text"
                value={option}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
                required
              />
              {formData.options.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(index)}
                  className="btn-outline"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={handleAddOption}
            className="btn-outline"
          >
            + Add Option
          </button>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startTime">Start Time *</label>
            <input
              id="startTime"
              type="datetime-local"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="endTime">End Time *</label>
            <input
              id="endTime"
              type="datetime-local"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="boundaryHash">Location Boundary (IPFS Hash)</label>
          <input
            id="boundaryHash"
            type="text"
            value={formData.boundaryHash}
            onChange={(e) => setFormData({ ...formData, boundaryHash: e.target.value })}
            placeholder="QmXXXXXX... (IPFS hash of GeoJSON boundary)"
          />
          <p className="form-help">
            For this demo, using a mock boundary hash. In production, upload a GeoJSON boundary to IPFS.
          </p>
        </div>

        {error && (
          <div className="alert alert-error">{error}</div>
        )}

        <button
          type="submit"
          disabled={creating}
          className="btn-primary btn-large"
        >
          {creating ? 'Creating Poll...' : 'Create Poll'}
        </button>
      </form>
    </div>
  );
}

export default CreatePollPage;

