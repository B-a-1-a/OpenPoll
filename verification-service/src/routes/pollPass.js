const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { signEIP712Message, verifyEIP712Signature } = require('../utils/crypto');
const db = require('../utils/database');

// EIP-712 Domain for poll passes
const POLL_PASS_DOMAIN = {
  name: 'OpenPoll Poll Pass',
  version: '1',
  chainId: 1337
};

const POLL_PASS_TYPES = {
  PollPass: [
    { name: 'userAddress', type: 'address' },
    { name: 'pollId', type: 'string' },
    { name: 'passId', type: 'string' },
    { name: 'presencePassed', type: 'bool' },
    { name: 'uniquenessPassed', type: 'bool' },
    { name: 'issuedAt', type: 'uint256' },
    { name: 'expiresAt', type: 'uint256' }
  ]
};

// Import domains from other routes (in production, these would be in a shared config)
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
 * POST /api/issuePollPass
 * Issues a poll-scoped pass after verifying both presence and uniqueness tokens
 */
router.post('/issuePollPass', async (req, res) => {
  try {
    const { presenceToken, uniquenessToken } = req.body;

    if (!presenceToken || !uniquenessToken) {
      return res.status(400).json({ error: 'Both presenceToken and uniquenessToken are required' });
    }

    const now = Math.floor(Date.now() / 1000);

    // Verify presence token signature and expiration
    const presenceMessage = {
      userAddress: presenceToken.userAddress,
      pollId: presenceToken.pollId,
      presenceChecked: presenceToken.presenceChecked,
      issuedAt: presenceToken.issuedAt,
      expiresAt: presenceToken.expiresAt,
      tokenId: presenceToken.tokenId
    };

    const presenceSigner = verifyEIP712Signature(
      PRESENCE_DOMAIN,
      PRESENCE_TYPES,
      presenceMessage,
      presenceToken.signature
    );

    if (!presenceSigner) {
      return res.status(401).json({ error: 'Invalid presence token signature' });
    }

    if (presenceToken.expiresAt < now) {
      return res.status(401).json({ error: 'Presence token has expired' });
    }

    // Verify uniqueness token signature
    const uniquenessMessage = {
      pollScopedTag: uniquenessToken.pollScopedTag,
      pollId: uniquenessToken.pollId,
      issuedAt: uniquenessToken.issuedAt,
      tokenId: uniquenessToken.tokenId
    };

    const uniquenessSigner = verifyEIP712Signature(
      UNIQUENESS_DOMAIN,
      UNIQUENESS_TYPES,
      uniquenessMessage,
      uniquenessToken.signature
    );

    if (!uniquenessSigner) {
      return res.status(401).json({ error: 'Invalid uniqueness token signature' });
    }

    // Verify both tokens are for the same poll
    if (presenceToken.pollId !== uniquenessToken.pollId) {
      return res.status(400).json({ error: 'Tokens are for different polls' });
    }

    // Check if a pass already exists for this user and poll
    const existingPass = db.prepare(`
      SELECT pass_id, status FROM poll_passes
      WHERE user_address = ? AND poll_id = ?
    `).get(presenceToken.userAddress, presenceToken.pollId);

    if (existingPass) {
      return res.status(409).json({ 
        error: 'A pass already exists for this poll',
        passId: existingPass.pass_id,
        status: existingPass.status
      });
    }

    // Create poll pass
    const passId = uuidv4();
    const expiryMinutes = parseInt(process.env.POLL_PASS_EXPIRY_MINUTES) || 1440; // 24 hours default
    const expiresAt = now + (expiryMinutes * 60);

    const pollPassMessage = {
      userAddress: presenceToken.userAddress,
      pollId: presenceToken.pollId,
      passId,
      presencePassed: true,
      uniquenessPassed: true,
      issuedAt: now,
      expiresAt
    };

    // Sign the poll pass
    const signature = await signEIP712Message(POLL_PASS_DOMAIN, POLL_PASS_TYPES, pollPassMessage);

    // Store poll pass in database
    db.prepare(`
      INSERT INTO poll_passes 
      (pass_id, user_address, poll_id, presence_passed, uniqueness_passed, issued_at, expires_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'ISSUED')
    `).run(
      passId,
      presenceToken.userAddress,
      presenceToken.pollId,
      1,
      1,
      now,
      expiresAt
    );

    res.json({
      success: true,
      pollPass: {
        ...pollPassMessage,
        signature
      }
    });

  } catch (error) {
    console.error('Error issuing poll pass:', error);
    res.status(500).json({ error: 'Failed to issue poll pass' });
  }
});

/**
 * POST /api/markPassUsed
 * Marks a poll pass as used (called by the smart contract or after registration)
 */
router.post('/markPassUsed', async (req, res) => {
  try {
    const { passId } = req.body;

    if (!passId) {
      return res.status(400).json({ error: 'passId is required' });
    }

    const now = Math.floor(Date.now() / 1000);

    const result = db.prepare(`
      UPDATE poll_passes
      SET status = 'USED', used_at = ?
      WHERE pass_id = ? AND status = 'ISSUED'
    `).run(now, passId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Pass not found or already used' });
    }

    res.json({ success: true, message: 'Pass marked as used' });

  } catch (error) {
    console.error('Error marking pass as used:', error);
    res.status(500).json({ error: 'Failed to mark pass as used' });
  }
});

/**
 * GET /api/pollPass/:passId
 * Get poll pass details (for verification)
 */
router.get('/pollPass/:passId', (req, res) => {
  try {
    const { passId } = req.params;

    const pass = db.prepare(`
      SELECT * FROM poll_passes WHERE pass_id = ?
    `).get(passId);

    if (!pass) {
      return res.status(404).json({ error: 'Pass not found' });
    }

    res.json({
      success: true,
      pass: {
        passId: pass.pass_id,
        pollId: pass.poll_id,
        status: pass.status,
        issuedAt: pass.issued_at,
        expiresAt: pass.expires_at,
        usedAt: pass.used_at
      }
    });

  } catch (error) {
    console.error('Error fetching poll pass:', error);
    res.status(500).json({ error: 'Failed to fetch poll pass' });
  }
});

module.exports = router;

