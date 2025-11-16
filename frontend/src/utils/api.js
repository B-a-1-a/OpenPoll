import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Request a presence token from the verification service
 */
export async function requestPresenceToken(userAddress, pollId, isInsideBoundary) {
  const timestamp = Date.now();
  
  const response = await api.post('/issuePresenceToken', {
    userAddress,
    pollId,
    isInsideBoundary,
    timestamp
  });
  
  return response.data.token;
}

/**
 * Request a uniqueness token from the verification service
 */
export async function requestUniquenessToken(userAddress, pollId, deviceFingerprint) {
  const response = await api.post('/issueUniquenessToken', {
    userAddress,
    pollId,
    deviceFingerprint
  });
  
  return response.data.token;
}

/**
 * Request a poll pass by combining presence and uniqueness tokens
 */
export async function requestPollPass(presenceToken, uniquenessToken) {
  const response = await api.post('/issuePollPass', {
    presenceToken,
    uniquenessToken
  });
  
  return response.data.pollPass;
}

/**
 * Mark a poll pass as used
 */
export async function markPassAsUsed(passId) {
  const response = await api.post('/markPassUsed', {
    passId
  });
  
  return response.data;
}

/**
 * Get poll pass details
 */
export async function getPollPassDetails(passId) {
  const response = await api.get(`/pollPass/${passId}`);
  return response.data.pass;
}

