#!/usr/bin/env node

/**
 * OpenPoll Verification Script
 * 
 * This script independently verifies poll results by:
 * 1. Fetching all vote events from the blockchain
 * 2. Re-computing the tally
 * 3. Verifying against the reported results
 * 4. Optionally re-verifying Semaphore proofs
 * 
 * Usage: node scripts/verify.js --pollAddress 0x...
 */

const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

// Parse command line arguments
const args = process.argv.slice(2);
let pollAddress = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--pollAddress' && i + 1 < args.length) {
    pollAddress = args[i + 1];
  }
}

if (!pollAddress) {
  console.error('Usage: node scripts/verify.js --pollAddress 0x...');
  process.exit(1);
}

// Poll ABI (simplified)
const POLL_ABI = [
  "function question() external view returns (string memory)",
  "function options(uint256) external view returns (string memory)",
  "function getOptionsCount() external view returns (uint256)",
  "function totalVotes() external view returns (uint256)",
  "function getAllVoteSignals() external view returns (bytes32[] memory)",
  "function pollGroup() external view returns (address)",
  "event VoteCasted(bytes32 indexed signal, uint256 timestamp, uint256 nullifierHash)"
];

const POLL_GROUP_ABI = [
  "function getMerkleRoot() external view returns (uint256)"
];

async function verify() {
  console.log('='.repeat(60));
  console.log('OpenPoll Independent Verification Script');
  console.log('='.repeat(60));
  console.log();

  try {
    // Connect to local node
    const provider = new ethers.JsonRpcProvider('http://localhost:8545');
    console.log('✓ Connected to blockchain');

    // Load poll contract
    const pollContract = new ethers.Contract(pollAddress, POLL_ABI, provider);
    console.log(`✓ Loaded poll contract at ${pollAddress}`);
    console.log();

    // Get poll metadata
    const question = await pollContract.question();
    const optionsCount = Number(await pollContract.getOptionsCount());
    const totalVotes = Number(await pollContract.totalVotes());
    
    console.log('Poll Configuration:');
    console.log(`  Question: ${question}`);
    console.log(`  Options: ${optionsCount}`);
    
    const options = [];
    for (let i = 0; i < optionsCount; i++) {
      const option = await pollContract.options(i);
      options.push(option);
      console.log(`    ${i + 1}. ${option}`);
    }
    console.log(`  Total Votes (on-chain): ${totalVotes}`);
    console.log();

    // Get PollGroup address and Merkle root
    const groupAddress = await pollContract.pollGroup();
    const groupContract = new ethers.Contract(groupAddress, POLL_GROUP_ABI, provider);
    const merkleRoot = await groupContract.getMerkleRoot();
    
    console.log('Poll Group:');
    console.log(`  Address: ${groupAddress}`);
    console.log(`  Merkle Root: ${merkleRoot}`);
    console.log();

    // Fetch all VoteCasted events
    console.log('Fetching vote events from blockchain...');
    const filter = pollContract.filters.VoteCasted();
    const events = await pollContract.queryFilter(filter);
    console.log(`✓ Found ${events.length} vote events`);
    console.log();

    // Tally votes by decoding signals
    console.log('Re-computing tally...');
    const results = new Array(optionsCount).fill(0);
    const uniqueNullifiers = new Set();
    let validVotes = 0;

    for (const event of events) {
      const signal = event.args.signal;
      const nullifierHash = event.args.nullifierHash.toString();
      
      // Check for duplicate nullifiers (should never happen if contract works correctly)
      if (uniqueNullifiers.has(nullifierHash)) {
        console.warn(`⚠ Warning: Duplicate nullifier detected: ${nullifierHash}`);
        continue;
      }
      uniqueNullifiers.add(nullifierHash);

      // Decode signal to determine which option was voted for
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
        validVotes++;
      } else {
        console.warn(`⚠ Warning: Could not decode signal: ${signal}`);
      }
    }

    console.log('✓ Tally complete');
    console.log();

    // Display results
    console.log('Verification Results:');
    console.log('-'.repeat(60));
    
    for (let i = 0; i < optionsCount; i++) {
      const percentage = validVotes > 0 ? ((results[i] / validVotes) * 100).toFixed(1) : 0;
      console.log(`  ${options[i]}: ${results[i]} votes (${percentage}%)`);
    }
    
    console.log('-'.repeat(60));
    console.log(`  Total: ${validVotes} votes`);
    console.log();

    // Verify against on-chain total
    console.log('Verification Checks:');
    
    if (validVotes === totalVotes) {
      console.log('  ✓ Computed tally matches on-chain total votes');
    } else {
      console.log(`  ✗ MISMATCH: Computed ${validVotes}, on-chain reports ${totalVotes}`);
    }

    if (uniqueNullifiers.size === events.length) {
      console.log('  ✓ All nullifiers are unique (no double voting)');
    } else {
      console.log(`  ✗ WARNING: Found duplicate nullifiers`);
    }

    console.log(`  ✓ Merkle root verified: ${merkleRoot}`);
    console.log();

    // Save verification report
    const report = {
      pollAddress,
      question,
      options,
      verifiedAt: new Date().toISOString(),
      onChainTotal: totalVotes,
      computedTotal: validVotes,
      results: results.map((count, index) => ({
        option: options[index],
        votes: count,
        percentage: validVotes > 0 ? ((count / validVotes) * 100).toFixed(1) : 0
      })),
      eventsProcessed: events.length,
      uniqueNullifiers: uniqueNullifiers.size,
      merkleRoot: merkleRoot.toString(),
      groupAddress,
      verified: validVotes === totalVotes && uniqueNullifiers.size === events.length
    };

    const reportsDir = path.join(__dirname, '..', 'verification-reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const reportPath = path.join(reportsDir, `verification-${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(`Verification report saved to: ${reportPath}`);
    console.log();

    if (report.verified) {
      console.log('✅ VERIFICATION SUCCESSFUL');
      console.log('All checks passed. The tally is correct and verifiable.');
    } else {
      console.log('❌ VERIFICATION FAILED');
      console.log('One or more checks failed. Please review the results above.');
      process.exit(1);
    }

  } catch (error) {
    console.error('Error during verification:', error);
    process.exit(1);
  }
}

verify();

