const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { signEIP712Message, hashWithSalt, derivePollScopedTag } = require('../utils/crypto');
const db = require('../utils/database');

// EIP-712 Domain for uniqueness tokens
const UNIQUENESS_DOMAIN = {
  name: 'OpenPoll Uniqueness Verification',
  version: '1',
  chainId: 1337
};

const UNIQUENESS_TYPES = {
  UniquenessToken: [
    { name: 'pollScopedTag', type: 'string' },
    { name: 'pollId', type: 'string' },
    { name: 'issuedAt', type: 'uint256' },
    { name: 'tokenId', type: 'string' }
  ]
};

/**
 * POST /api/issueUniquenessToken
 * Issues a uniqueness token based on device fingerprint or phone verification
 * Uses poll-scoped tags to prevent cross-poll correlation
 */
router.post('/issueUniquenessToken', async (req, res) => {
  try {
    const { userAddress, pollId, deviceFingerprint, phoneHash } = req.body;

    // Validation
    if (!userAddress || !pollId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!deviceFingerprint && !phoneHash) {
      return res.status(400).json({ error: 'Either deviceFingerprint or phoneHash is required' });
    }

    const now = Date.now();
    const issuedAt = Math.floor(now / 1000);

    let baseHash;
    let verificationId;

    // Check if user already has a base verification
    if (phoneHash) {
      // Use phone-based verification (more robust)
      const existing = db.prepare(`
        SELECT id FROM uniqueness_verifications
        WHERE phone_hash = ?
      `).get(phoneHash);

      if (existing) {
        verificationId = existing.id;
        baseHash = phoneHash;
      } else {
        // Create new verification record
        verificationId = uuidv4();
        baseHash = phoneHash;
        db.prepare(`
          INSERT INTO uniqueness_verifications (id, user_address, phone_hash, created_at)
          VALUES (?, ?, ?, ?)
        `).run(verificationId, userAddress, phoneHash, issuedAt);
      }
    } else {
      // Use device fingerprint (hackathon MVP)
      const fingerprintHash = hashWithSalt(deviceFingerprint, 'openpoll_salt');
      
      const existing = db.prepare(`
        SELECT id FROM uniqueness_verifications
        WHERE device_fingerprint_hash = ?
      `).get(fingerprintHash);

      if (existing) {
        verificationId = existing.id;
        baseHash = fingerprintHash;
      } else {
        // Create new verification record
        verificationId = uuidv4();
        baseHash = fingerprintHash;
        db.prepare(`
          INSERT INTO uniqueness_verifications (id, user_address, device_fingerprint_hash, created_at)
          VALUES (?, ?, ?, ?)
        `).run(verificationId, userAddress, fingerprintHash, issuedAt);
      }
    }

    // Derive poll-scoped tag (prevents cross-poll correlation)
    const pollScopedTag = derivePollScopedTag(baseHash, pollId);

    // Check if this poll-scoped tag was already used for this poll
    const existingPass = db.prepare(`
      SELECT pass_id FROM poll_passes
      WHERE poll_id = ? AND user_address = ?
    `).get(pollId, userAddress);

    if (existingPass) {
      return res.status(409).json({ 
        error: 'You have already registered for this poll',
        existingPassId: existingPass.pass_id
      });
    }

    const tokenId = uuidv4();
    const message = {
      pollScopedTag,
      pollId,
      issuedAt,
      tokenId
    };

    // Sign the message
    const signature = await signEIP712Message(UNIQUENESS_DOMAIN, UNIQUENESS_TYPES, message);

    res.json({
      success: true,
      token: {
        ...message,
        signature
      },
      reused: !!existing
    });

  } catch (error) {
    console.error('Error issuing uniqueness token:', error);
    res.status(500).json({ error: 'Failed to issue uniqueness token' });
  }
});

module.exports = router;

