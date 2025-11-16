#!/usr/bin/env node

/**
 * Seed Demo Poll
 * 
 * This script creates a demo poll for the hackathon presentation
 * 
 * Usage: node scripts/seed-demo.js
 */

const { ethers } = require('hardhat');
const fs = require('fs');
const path = require('path');

async function seedDemo() {
  console.log('======================================');
  console.log('OpenPoll Demo Seeding Script');
  console.log('======================================\n');

  try {
    const [deployer] = await ethers.getSigners();
    console.log('Using account:', deployer.address);
    console.log('Balance:', ethers.formatEther(await ethers.provider.getBalance(deployer.address)), 'ETH\n');

    // Load deployment addresses
    const deploymentPath = path.join(__dirname, '..', 'deployments', 'latest.json');
    const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));

    const factoryAddress = deployment.contracts.PollFactory;
    console.log('PollFactory address:', factoryAddress);

    // Get factory contract
    const PollFactory = await ethers.getContractFactory('PollFactory');
    const factory = PollFactory.attach(factoryAddress);

    // Create demo poll: "Should San Francisco extend public transit hours?"
    console.log('\nCreating demo poll...');

    const question = "Should San Francisco extend public transit hours until 2 AM on weekends?";
    const options = ["Yes, extend hours", "No, keep current schedule", "Undecided"];
    
    // Start in 1 hour, end in 24 hours
    const now = Math.floor(Date.now() / 1000);
    const startTime = now + 3600; // 1 hour from now
    const endTime = now + 86400; // 24 hours from now

    // Mock boundary hash for San Francisco
    const boundaryHash = "QmSanFranciscoBoundaryHash";

    const tx = await factory.createPoll(
      question,
      options,
      startTime,
      endTime,
      boundaryHash
    );

    console.log('Transaction sent:', tx.hash);
    const receipt = await tx.wait();
    console.log('Transaction confirmed!');

    // Extract poll address from events
    const event = receipt.logs.find(log => {
      try {
        const parsed = factory.interface.parseLog(log);
        return parsed && parsed.name === 'PollCreated';
      } catch {
        return false;
      }
    });

    if (event) {
      const parsed = factory.interface.parseLog(event);
      const pollAddress = parsed.args.pollAddress;
      const pollGroupAddress = parsed.args.pollGroupAddress;

      console.log('\n✅ Demo poll created successfully!');
      console.log('Poll address:', pollAddress);
      console.log('PollGroup address:', pollGroupAddress);
      console.log('\nPoll Details:');
      console.log('  Question:', question);
      console.log('  Options:');
      options.forEach((opt, i) => {
        console.log(`    ${i + 1}. ${opt}`);
      });
      console.log('  Start time:', new Date(startTime * 1000).toLocaleString());
      console.log('  End time:', new Date(endTime * 1000).toLocaleString());
      console.log('  Boundary:', boundaryHash);

      // Save demo poll info
      const demoInfo = {
        pollAddress,
        pollGroupAddress,
        question,
        options,
        startTime,
        endTime,
        boundaryHash,
        createdAt: new Date().toISOString()
      };

      const demoPath = path.join(__dirname, '..', 'demo-poll.json');
      fs.writeFileSync(demoPath, JSON.stringify(demoInfo, null, 2));
      console.log('\nDemo info saved to:', demoPath);

      console.log('\n📝 Next Steps:');
      console.log('1. Start the verification service: npm run verification-service');
      console.log('2. Start the tallying service: npm run tallying-service');
      console.log('3. Start the frontend: npm run frontend');
      console.log(`4. Navigate to http://localhost:3000/poll/${pollAddress}`);
      console.log('5. Connect your wallet and test the voting flow');

    } else {
      console.log('⚠️  Could not extract poll address from transaction');
    }

  } catch (error) {
    console.error('Error seeding demo:', error);
    process.exit(1);
  }
}

seedDemo();

