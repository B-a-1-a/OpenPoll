const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { ethers } = require('ethers');
const Database = require('better-sqlite3');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Initialize database
const dbPath = path.join(__dirname, '..', 'tallies.db');
const db = new Database(dbPath);

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS poll_tallies (
    poll_address TEXT PRIMARY KEY,
    last_updated INTEGER NOT NULL,
    total_votes INTEGER NOT NULL,
    results TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vote_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_address TEXT NOT NULL,
    signal TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    nullifier_hash TEXT NOT NULL,
    transaction_hash TEXT NOT NULL,
    UNIQUE(poll_address, nullifier_hash)
  );
`);

// Middleware
app.use(cors());
app.use(express.json());

// ABI for Poll contract (simplified)
const POLL_ABI = [
  "event VoteCasted(bytes32 indexed signal, uint256 timestamp, uint256 nullifierHash)",
  "function getAllVoteSignals() external view returns (bytes32[] memory)",
  "function getOptionsCount() external view returns (uint256)",
  "function totalVotes() external view returns (uint256)",
  "function question() external view returns (string memory)",
  "function options(uint256) external view returns (string memory)"
];

// Get provider
const getProvider = () => {
  const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
  return new ethers.JsonRpcProvider(rpcUrl);
};

/**
 * Tally votes for a poll by listening to VoteCasted events
 */
async function tallyPollVotes(pollAddress) {
  try {
    const provider = getProvider();
    const pollContract = new ethers.Contract(pollAddress, POLL_ABI, provider);

    // Get all VoteCasted events
    const filter = pollContract.filters.VoteCasted();
    const events = await pollContract.queryFilter(filter);

    // Get options count
    const optionsCount = Number(await pollContract.getOptionsCount());

    // Initialize results
    const results = new Array(optionsCount).fill(0);
    const voteEvents = [];

    // Process each event
    for (const event of events) {
      const signal = event.args.signal;
      const timestamp = Number(event.args.timestamp);
      const nullifierHash = event.args.nullifierHash.toString();
      const txHash = event.transactionHash;

      // Decode signal to determine which option was voted for
      // Signal is the hash of the option index
      // We need to check which option hash matches
      let optionIndex = -1;
      for (let i = 0; i < optionsCount; i++) {
        const expectedSignal = ethers.keccak256(ethers.toUtf8Bytes(i.toString()));
        if (signal === expectedSignal) {
          optionIndex = i;
          break;
        }
      }

      if (optionIndex !== -1) {
        results[optionIndex]++;
      }

      voteEvents.push({
        poll_address: pollAddress.toLowerCase(),
        signal: signal,
        timestamp,
        nullifier_hash: nullifierHash,
        transaction_hash: txHash
      });
    }

    // Store vote events (skip duplicates)
    const insertEvent = db.prepare(`
      INSERT OR IGNORE INTO vote_events 
      (poll_address, signal, timestamp, nullifier_hash, transaction_hash)
      VALUES (?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((events) => {
      for (const event of events) {
        insertEvent.run(
          event.poll_address,
          event.signal,
          event.timestamp,
          event.nullifier_hash,
          event.transaction_hash
        );
      }
    });

    insertMany(voteEvents);

    // Store tally
    const now = Math.floor(Date.now() / 1000);
    db.prepare(`
      INSERT OR REPLACE INTO poll_tallies 
      (poll_address, last_updated, total_votes, results)
      VALUES (?, ?, ?, ?)
    `).run(
      pollAddress.toLowerCase(),
      now,
      results.reduce((a, b) => a + b, 0),
      JSON.stringify(results)
    );

    return {
      pollAddress,
      totalVotes: results.reduce((a, b) => a + b, 0),
      results,
      lastUpdated: now,
      eventsProcessed: events.length
    };

  } catch (error) {
    console.error('Error tallying votes:', error);
    throw error;
  }
}

/**
 * GET /tally/:pollAddress
 * Get current tally for a poll
 */
app.get('/tally/:pollAddress', async (req, res) => {
  try {
    const { pollAddress } = req.params;

    // Try to get from database first
    let tally = db.prepare(`
      SELECT * FROM poll_tallies WHERE poll_address = ?
    `).get(pollAddress.toLowerCase());

    // If not in DB or outdated (>30 seconds), refresh
    const now = Math.floor(Date.now() / 1000);
    if (!tally || (now - tally.last_updated) > 30) {
      const freshTally = await tallyPollVotes(pollAddress);
      
      res.json({
        success: true,
        tally: {
          pollAddress: freshTally.pollAddress,
          totalVotes: freshTally.totalVotes,
          results: freshTally.results,
          lastUpdated: freshTally.lastUpdated
        }
      });
    } else {
      res.json({
        success: true,
        tally: {
          pollAddress: tally.poll_address,
          totalVotes: tally.total_votes,
          results: JSON.parse(tally.results),
          lastUpdated: tally.last_updated
        }
      });
    }

  } catch (error) {
    console.error('Error getting tally:', error);
    res.status(500).json({ error: 'Failed to get tally' });
  }
});

/**
 * POST /tally/:pollAddress/refresh
 * Force refresh tally for a poll
 */
app.post('/tally/:pollAddress/refresh', async (req, res) => {
  try {
    const { pollAddress } = req.params;
    const tally = await tallyPollVotes(pollAddress);
    
    res.json({
      success: true,
      tally: {
        pollAddress: tally.pollAddress,
        totalVotes: tally.totalVotes,
        results: tally.results,
        lastUpdated: tally.lastUpdated
      }
    });

  } catch (error) {
    console.error('Error refreshing tally:', error);
    res.status(500).json({ error: 'Failed to refresh tally' });
  }
});

/**
 * GET /events/:pollAddress
 * Get all vote events for a poll
 */
app.get('/events/:pollAddress', (req, res) => {
  try {
    const { pollAddress } = req.params;

    const events = db.prepare(`
      SELECT * FROM vote_events 
      WHERE poll_address = ?
      ORDER BY timestamp DESC
    `).all(pollAddress.toLowerCase());

    res.json({
      success: true,
      events
    });

  } catch (error) {
    console.error('Error getting events:', error);
    res.status(500).json({ error: 'Failed to get events' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: Date.now() });
});

app.listen(PORT, () => {
  console.log(`OpenPoll Tallying Service running on port ${PORT}`);
});

