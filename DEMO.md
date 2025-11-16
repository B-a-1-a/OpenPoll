# OpenPoll Demo Script

This document provides a complete demo script for presenting OpenPoll at a hackathon.

## Pre-Demo Setup (5 minutes)

### 1. Start Local Blockchain

```bash
# Terminal 1
npx hardhat node
```

### 2. Deploy Contracts

```bash
# Terminal 2
npm run deploy
```

This will:
- Deploy the Semaphore Verifier
- Deploy the PollFactory
- Save addresses to `deployments/latest.json`

### 3. Create Demo Poll

```bash
npm run seed-demo
```

This creates a poll: "Should San Francisco extend public transit hours until 2 AM on weekends?"

### 4. Start Services

```bash
# Terminal 3
npm run verification-service

# Terminal 4
npm run tallying-service

# Terminal 5
cd frontend && npm install && npm run dev
```

Or use the combined command:
```bash
npm run dev
```

### 5. Generate Private Key for Verification Service

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Add to `verification-service/.env`:
```
SIGNING_PRIVATE_KEY=your_generated_key
JWT_SECRET=your_jwt_secret
```

---

## Demo Script (3 minutes)

### Part 1: The Problem (30 seconds)

"Traditional polling has three major problems:

1. **No Privacy:** Anyone can see how you voted
2. **No Verifiability:** You can't independently verify results
3. **Geographic Restrictions:** Hard to enforce location-based eligibility

OpenPoll solves all three using zero-knowledge proofs and on-device geofencing."

### Part 2: Creating a Poll (30 seconds)

1. Navigate to http://localhost:3000
2. Click "Create Poll"
3. Show the form:
   - Question
   - Multiple options
   - Start/end times
   - Location boundary (IPFS hash)
4. "In production, the boundary would be a GeoJSON uploaded to IPFS"

### Part 3: The Voting Flow (2 minutes)

#### Step 1: Location Verification

1. Navigate to the demo poll
2. Click "Check Eligibility"
3. **Show consent modal:**
   - "We'll check if you're inside the boundary"
   - "Your exact location won't be stored or shared"
   - Only yes/no result is sent
4. **On-device check:**
   - Browser gets GPS coordinates
   - Turf.js checks point-in-polygon
   - Result sent to verification service
5. "Notice: coordinates never leave the device"

#### Step 2: Uniqueness Verification

1. **Device fingerprint generated**
   - Uses @fingerprintjs/fingerprintjs
   - Stored locally for reuse
2. **Poll-scoped tag created**
   - Prevents same device from voting twice
   - But can't link votes across polls

#### Step 3: Registration

1. **Poll pass issued**
   - Combines presence + uniqueness tokens
   - Time-bound (expires with poll)
2. **Semaphore identity created**
   - New identity per poll
   - Stored in localStorage
   - Added to Merkle tree

#### Step 4: Cast Vote

1. Select an option
2. "This is where Semaphore generates a zero-knowledge proof"
3. **What the proof proves:**
   - "I'm in the registered voter group"
   - "I haven't voted before"
   - "This is my vote"
   - WITHOUT revealing who you are
4. Vote submitted to blockchain

### Part 4: Transparency & Auditability (30 seconds)

1. Navigate to Audit Page
2. **Show public information:**
   - Poll configuration
   - Location boundary on map
   - Smart contract addresses
   - Merkle root
   - Vote tally with percentages
   - Vote events (transaction hashes)
3. **Show what's private:**
   - Who voted for what
   - Exact coordinates
   - Cross-poll linkage

### Part 5: Independent Verification (30 seconds)

```bash
node scripts/verify.js --pollAddress 0x...
```

**What it does:**
1. Fetches all votes from blockchain
2. Re-computes the tally
3. Verifies nullifiers are unique
4. Checks against on-chain total
5. Generates verification report

"Anyone can run this script. The results are independently verifiable."

---

## Key Talking Points

### Why Blockchain?

1. **Tamper-Evident:** Every poll state is recorded on-chain
2. **Independent Verification:** Anyone can verify results
3. **No Central Authority:** No single point of failure
4. **Transparent by Default:** All votes are public, but anonymous

### Privacy Architecture

1. **On-Device Geofencing:**
   - Coordinates checked locally
   - Only boolean result transmitted
   - No location tracking

2. **Zero-Knowledge Proofs:**
   - Prove eligibility without revealing identity
   - Semaphore protocol for anonymity sets
   - Each poll has independent group

3. **Poll-Scoped Passes:**
   - Single-use, time-bound
   - Can't be reused or shared
   - Unlinkable across polls

### Production Considerations

**What we'd add for production:**

1. **Real Semaphore Verifier**
   - Current one is a mock for demo
   - Would use Groth16 proof verification

2. **Robust Anti-Spoofing**
   - Multiple location signals
   - Device attestation
   - Behavioral analysis

3. **Identity Layer**
   - Government ID verification
   - Biometric confirmation
   - Multi-factor authentication

4. **Audit Tooling**
   - Batch verification
   - Automated monitoring
   - Anomaly detection

---

## Test Scenarios

### Happy Path

1. User inside boundary
2. First time voting in this poll
3. Selects option, vote succeeds
4. Can view on audit page

### Edge Cases

1. **Outside boundary:** Shows error, can't proceed
2. **Already voted:** Rejected at uniqueness check
3. **Poll closed:** Can't vote, can view results
4. **Mock location detected:** Warning shown

---

## Q&A Preparation

### Expected Questions

**Q: How do you prevent vote buying?**
A: The zero-knowledge proof means voters can't prove how they voted, making vote buying ineffective.

**Q: What if the verification service goes down?**
A: It's only needed during registration. Once registered, votes go directly to blockchain. For production, we'd decentralize the verification service.

**Q: Can you audit who voted?**
A: You can verify that all voters were eligible (had valid passes), but you can't link specific people to specific votes.

**Q: What about Sybil attacks?**
A: Multiple layers: device fingerprint, location check, and optional phone/email verification. For production, we'd use government IDs.

**Q: Why not just use Snapshot?**
A: Snapshot is great for DAO governance but doesn't enforce geographic eligibility or prevent collusion as strongly as MACI-style systems.

---

## Backup Demo

If something breaks:

1. Have screenshots/video ready
2. Walk through the architecture
3. Show the code highlights
4. Demonstrate the verifier script offline

---

## Post-Demo Resources

**GitHub:** [Your Repo URL]

**Architecture Diagram:** Show the flow diagram

**Documentation:** Point to SETUP.md and README.md

**Try it Yourself:**
```bash
git clone [your-repo]
cd OpenPoll
npm install
npm run dev
```

