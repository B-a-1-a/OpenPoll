# OpenPoll Setup Guide

## Prerequisites

- Node.js v18+ and npm
- Git

## Installation

### 1. Install Dependencies

```bash
# Install root dependencies (Hardhat & Semaphore)
npm install

# Install verification service dependencies
cd verification-service
npm install
cd ..
```

### 2. Configure Environment

Create a `.env` file in the `verification-service` directory:

```bash
cd verification-service
cp .env.example .env
```

Edit `.env` and set:
- `SIGNING_PRIVATE_KEY`: A private key for signing attestations (generate a new one for testing)
- `JWT_SECRET`: A random secret for JWT tokens

To generate a test private key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Deploy Smart Contracts

```bash
# Start local Hardhat network (in a separate terminal)
npx hardhat node

# Deploy contracts (in another terminal)
npm run deploy
```

This will create a `deployments/latest.json` file with contract addresses.

### 4. Start Verification Service

```bash
npm run verification-service
```

The service will start on `http://localhost:3001`

### 5. Frontend Setup (Next Phase)

Frontend will be set up in Phase 2.

## Project Structure

```
OpenPoll/
├── contracts/           # Solidity smart contracts
│   ├── PollFactory.sol  # Factory for creating polls
│   ├── Poll.sol         # Individual poll contract
│   ├── PollGroup.sol    # Semaphore group for each poll
│   └── SemaphoreVerifier.sol  # Mock verifier for demo
├── verification-service/  # Node.js attestation service
│   ├── src/
│   │   ├── server.js    # Express server
│   │   ├── routes/      # API endpoints
│   │   └── utils/       # Database & crypto utilities
│   └── openpoll.db      # SQLite database (created on first run)
├── scripts/             # Deployment scripts
├── deployments/         # Deployed contract addresses
└── frontend/            # React frontend (Phase 2)
```

## API Endpoints

### Verification Service

- `POST /api/issuePresenceToken` - Issue a presence attestation
- `POST /api/issueUniquenessToken` - Issue a uniqueness attestation  
- `POST /api/issuePollPass` - Issue a poll pass from presence + uniqueness tokens
- `POST /api/markPassUsed` - Mark a pass as used after registration
- `GET /api/pollPass/:passId` - Get pass details
- `GET /health` - Health check

## Development Workflow

1. Make contract changes
2. Compile: `npx hardhat compile`
3. Test: `npx hardhat test` (tests to be added)
4. Deploy to local network: `npm run deploy`

## Next Steps

- [ ] Implement frontend with geofencing
- [ ] Add anti-spoofing detection
- [ ] Implement voting flow
- [ ] Create audit page
- [ ] Build verifier script

