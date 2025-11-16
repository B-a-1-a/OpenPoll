import FingerprintJS from '@fingerprintjs/fingerprintjs';

let fpPromise = null;

/**
 * Initialize FingerprintJS
 */
function initFingerprint() {
  if (!fpPromise) {
    fpPromise = FingerprintJS.load();
  }
  return fpPromise;
}

/**
 * Get device fingerprint
 * @returns {Promise<String>} - Unique device fingerprint
 */
export async function getDeviceFingerprint() {
  try {
    const fp = await initFingerprint();
    const result = await fp.get();
    return result.visitorId;
  } catch (error) {
    console.error('Error generating fingerprint:', error);
    // Fallback to a combination of browser properties
    return generateFallbackFingerprint();
  }
}

/**
 * Fallback fingerprint generation if FingerprintJS fails
 */
function generateFallbackFingerprint() {
  const components = [
    navigator.userAgent,
    navigator.language,
    new Date().getTimezoneOffset(),
    screen.width + 'x' + screen.height,
    screen.colorDepth
  ];
  
  const str = components.join('|');
  return simpleHash(str);
}

/**
 * Simple hash function
 */
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Check if fingerprint is cached in localStorage
 */
export function getCachedFingerprint() {
  return localStorage.getItem('deviceFingerprint');
}

/**
 * Cache fingerprint in localStorage
 */
export function cacheFingerprint(fingerprint) {
  localStorage.setItem('deviceFingerprint', fingerprint);
}

/**
 * Get or generate and cache device fingerprint
 */
export async function getOrCreateFingerprint() {
  let fingerprint = getCachedFingerprint();
  
  if (!fingerprint) {
    fingerprint = await getDeviceFingerprint();
    cacheFingerprint(fingerprint);
  }
  
  return fingerprint;
}

