import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point, polygon } from '@turf/helpers';

/**
 * Check if a coordinate point is inside a GeoJSON polygon boundary
 * @param {Array} coordinates - [longitude, latitude]
 * @param {Object} boundaryGeoJSON - GeoJSON polygon object
 * @param {Number} tolerance - Tolerance in meters for boundary edges (default 50m)
 * @returns {Boolean} - true if inside or within tolerance, false otherwise
 */
export function isPointInsideBoundary(coordinates, boundaryGeoJSON, tolerance = 50) {
  try {
    const pt = point(coordinates);
    const poly = polygon(boundaryGeoJSON.geometry.coordinates);
    
    const isInside = booleanPointInPolygon(pt, poly);
    
    // TODO: For production, add tolerance buffer around boundary
    // This would require @turf/buffer to create a buffered polygon
    // For hackathon, we'll accept the direct point-in-polygon result
    
    return isInside;
  } catch (error) {
    console.error('Error checking boundary:', error);
    return false;
  }
}

/**
 * Get user's current location
 * @returns {Promise<{latitude: Number, longitude: Number, accuracy: Number}>}
 */
export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        });
      },
      (error) => {
        let message = 'Unable to retrieve location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Location permission denied. Please enable location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out.';
            break;
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
}

/**
 * Detect if mock location is enabled
 * This is a basic check - more sophisticated checks would be needed for production
 * @param {Object} position - Geolocation position object
 * @returns {Boolean}
 */
export function detectMockLocation(position) {
  // Check for suspiciously high accuracy (< 10m is unusual for real GPS)
  if (position.accuracy < 10) {
    console.warn('Suspiciously high GPS accuracy detected');
    return true;
  }
  
  // Check if position changes too quickly (would need multiple samples)
  // For hackathon, we'll just do basic checks
  
  // In production, you'd also check:
  // - Is the device in developer mode?
  // - Are mock location apps installed?
  // - Does the timestamp make sense?
  // - Is the velocity reasonable?
  
  return false;
}

/**
 * Fetch boundary data from IPFS or local storage
 * @param {String} boundaryHash - IPFS hash or reference
 * @returns {Promise<Object>} - GeoJSON boundary object
 */
export async function fetchBoundaryData(boundaryHash) {
  // For hackathon, we'll use mock data
  // In production, this would fetch from IPFS: https://ipfs.io/ipfs/${boundaryHash}
  
  // Mock San Francisco boundary (simplified)
  return {
    type: 'Feature',
    properties: {
      name: 'San Francisco'
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [-122.515, 37.708],
        [-122.515, 37.833],
        [-122.357, 37.833],
        [-122.357, 37.708],
        [-122.515, 37.708]
      ]]
    }
  };
}

