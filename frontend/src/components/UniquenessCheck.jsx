import { useState, useEffect } from 'react';
import { getOrCreateFingerprint } from '../utils/fingerprint';
import { requestUniquenessToken } from '../utils/api';
import './UniquenessCheck.css';

function UniquenessCheck({ pollId, userAddress, onSuccess, onError }) {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [isReused, setIsReused] = useState(false);

  useEffect(() => {
    checkUniqueness();
  }, []);

  const checkUniqueness = async () => {
    try {
      setChecking(true);
      setError(null);

      // Get or create device fingerprint
      const fingerprint = await getOrCreateFingerprint();

      // Request uniqueness token
      const response = await requestUniquenessToken(
        userAddress,
        pollId,
        fingerprint
      );

      setIsReused(response.reused);

      // Success!
      if (onSuccess) {
        onSuccess(response);
      }

    } catch (err) {
      console.error('Uniqueness check error:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to verify uniqueness';
      setError(errorMessage);
      
      if (onError) onError(errorMessage);
    } finally {
      setChecking(false);
    }
  };

  if (checking) {
    return (
      <div className="uniqueness-check">
        <div className="checking-status">
          <div className="spinner"></div>
          <p>Verifying device uniqueness...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="uniqueness-check">
        <div className="alert alert-error">
          <p>{error}</p>
          {error.includes('already registered') ? (
            <p className="error-detail">
              It looks like you've already registered for this poll from this device.
            </p>
          ) : (
            <button onClick={checkUniqueness} className="btn-primary">
              Try Again
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="uniqueness-check">
      <div className="alert alert-success">
        <p>✓ Uniqueness verified</p>
        {isReused && (
          <p className="reuse-notice">
            Using your existing verification (no need to re-verify)
          </p>
        )}
      </div>
    </div>
  );
}

export default UniquenessCheck;

