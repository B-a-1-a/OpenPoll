const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { signEIP712Message } = require('../utils/crypto');
const db = require('../utils/database');

// EIP-712 Domain for presence tokens
const PRESENCE_DOMAIN = {
  name: 'OpenPoll Presence Verification',
  version: '1',
  chainId: 1337
};

const PRESENCE_TYPES = {
  PresenceToken: [
    { name: 'userAddress', type: 'address' },
    { name: 'pollId', type: 'string' },
    { name: 'presenceChecked', type: 'bool' },
    { name: 'issuedAt', type: 'uint256' },
    { name: 'expiresAt', type: 'uint256' },
    { name: 'tokenId', type: 'string' }
  ]
};

/**
 * POST /api/issuePresenceToken
 * Issues a time-bound presence token after client confirms on-device boundary check
 */
router.post('/issuePresenceToken', async (req, res) => {
  try {
    const { userAddress, pollId, isInsideBoundary, timestamp } = req.body;

    // Validation
    if (!userAddress || !pollId || typeof isInsideBoundary !== 'boolean' || !timestamp) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check timestamp is recent (within last 60 seconds to prevent replay)
    const now = Date.now();
    const requestTimestamp = parseInt(timestamp);
    if (Math.abs(now - requestTimestamp) > 60000) {
      return res.status(400).json({ error: 'Timestamp too old or in the future' });
    }

    // Check if user is inside boundary
    if (!isInsideBoundary) {
      return res.status(403).json({ error: 'User is not inside the required boundary' });
    }

    // Create token
    const tokenId = uuidv4();
    const issuedAt = Math.floor(now / 1000);
    const expiryMinutes = parseInt(process.env.PRESENCE_TOKEN_EXPIRY_MINUTES) || 10;
    const expiresAt = issuedAt + (expiryMinutes * 60);

    const message = {
      userAddress,
      pollId,
      presenceChecked: true,
      issuedAt,
      expiresAt,
      tokenId
    };

    // Sign the message
    const signature = await signEIP712Message(PRESENCE_DOMAIN, PRESENCE_TYPES, message);

    // Log (without coordinates)
    db.prepare(`
      INSERT INTO presence_logs (poll_id, token_id, issued_at)
      VALUES (?, ?, ?)
    `).run(pollId, tokenId, issuedAt);

    res.json({
      success: true,
      token: {
        ...message,
        signature
      }
    });

  } catch (error) {
    console.error('Error issuing presence token:', error);
    res.status(500).json({ error: 'Failed to issue presence token' });
  }
});

module.exports = router;

