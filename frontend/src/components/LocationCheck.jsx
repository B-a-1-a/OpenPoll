import { useState } from 'react';
import { getCurrentLocation, isPointInsideBoundary, detectMockLocation } from '../utils/geofencing';
import { requestPresenceToken } from '../utils/api';
import './LocationCheck.css';

function LocationCheck({ pollId, boundaryData, onSuccess, onError }) {
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(null);
  const [showConsent, setShowConsent] = useState(true);

  const handleCheckLocation = async () => {
    try {
      setChecking(true);
      setError(null);

      // Get current location
      const location = await getCurrentLocation();
      
      // Detect mock location
      if (detectMockLocation(location)) {
        setError('We detected potential location spoofing. Please disable mock location and try again.');
        setChecking(false);
        return;
      }

      // Check if inside boundary (on-device - no coordinates sent)
      const coordinates = [location.longitude, location.latitude];
      const isInside = isPointInsideBoundary(coordinates, boundaryData);

      if (!isInside) {
        setError(`We couldn't confirm you're within the required boundary. Please try again from inside the designated area.`);
        if (onError) onError('Outside boundary');
        setChecking(false);
        return;
      }

      // Request presence token from verification service
      // NOTE: We send only the boolean result, NOT the coordinates
      const presenceToken = await requestPresenceToken(
        window.ethereum.selectedAddress,
        pollId,
        isInside
      );

      // Success!
      if (onSuccess) {
        onSuccess(presenceToken);
      }

    } catch (err) {
      console.error('Location check error:', err);
      setError(err.message || 'Failed to check location');
      if (onError) onError(err.message);
    } finally {
      setChecking(false);
    }
  };

  if (showConsent) {
    return (
      <div className="location-check-modal">
        <div className="modal-content">
          <h3>Location Verification Required</h3>
          <p className="consent-text">
            To vote in this poll, we'll briefly check if you're inside the required boundary.
          </p>
          <div className="alert alert-info">
            <strong>Privacy Protection:</strong>
            <ul>
              <li>Your exact location is checked on your device only</li>
              <li>Only a yes/no result is sent to our servers</li>
              <li>Your coordinates are never stored or shared</li>
            </ul>
          </div>
          <div className="modal-actions">
            <button 
              onClick={() => {
                setShowConsent(false);
                handleCheckLocation();
              }}
              className="btn-primary"
            >
              Check My Location
            </button>
            <button 
              onClick={() => {
                if (onError) onError('User denied location access');
              }}
              className="btn-outline"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="location-check">
      {checking && (
        <div className="checking-status">
          <div className="spinner"></div>
          <p>Verifying your location...</p>
        </div>
      )}
      {error && (
        <div className="alert alert-error">
          <p>{error}</p>
          <button onClick={handleCheckLocation} className="btn-primary">
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

export default LocationCheck;

