# OpenPoll

> Decentralized Polling Platform - Making Democracy More Liquid

OpenPoll is a privacy-preserving, location-aware voting dApp built with zero-knowledge proofs and blockchain technology. It enables elected officials to conduct transparent, verifiable polls while protecting voter privacy and enforcing geographic eligibility.

## 🌟 Key Features

- **🔒 Anonymous Voting:** Zero-knowledge proofs via Semaphore protocol
- **📍 Location-Based Eligibility:** On-device geofencing without exposing coordinates
- **🔍 Publicly Auditable:** Anyone can verify results independently
- **🛡️ Collusion-Resistant:** Each poll uses independent anonymity sets
- **♻️ Reusable Credentials:** Verify once, vote in multiple polls
- **⛓️ Blockchain-Backed:** Tamper-evident, immutable records

## 🏗️ Architecture

```
┌─────────────────┐
│     Frontend    │ (React + Vite)
│  - Geofencing   │
│  - Web3 wallet  │
│  - ZK proofs    │
└────────┬────────┘
         │
         ├──────────┐
         │          │
┌────────▼─────┐  ┌▼────────────────┐
│ Verification │  │ Tallying Service│
│   Service    │  │  (Node.js)      │
│  (Node.js)   │  └─────────────────┘
└──────┬───────┘
       │
┌──────▼──────────────────┐
│   Smart Contracts       │
│  - PollFactory          │
│  - Poll                 │
│  - PollGroup (Semaphore)│
└─────────────────────────┘
       │
┌──────▼────────┐
│  Blockchain   │
│  (EVM-based)  │
└───────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js v18+
- npm or yarn
- MetaMask or another Web3 wallet

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/OpenPoll.git
cd OpenPoll

# Install dependencies
npm install
cd verification-service && npm install && cd ..
cd tallying-service && npm install && cd ..
cd frontend && npm install && cd ..
```

### Setup

1. **Start local blockchain:**
```bash
npx hardhat node
```

2. **Deploy contracts:**
```bash
npm run deploy
```

3. **Configure verification service:**
```bash
cd verification-service
cp .env.example .env
# Edit .env with your private key
```

4. **Start services:**
```bash
# Option 1: Run all services together
npm run dev

# Option 2: Run individually
npm run verification-service  # Terminal 1
npm run tallying-service      # Terminal 2
npm run frontend              # Terminal 3
```

5. **Create demo poll:**
```bash
node scripts/seed-demo.js
```

6. **Open browser:**
Navigate to `http://localhost:3000`

## 📖 How It Works

### Two-Step Eligibility Verification

#### Step 1: Presence Check (Live Location)

1. User clicks "Check Eligibility"
2. Browser requests location permission
3. **On-device boundary check:**
   - Fetch poll boundary (GeoJSON)
   - Use Turf.js for point-in-polygon
   - Only send boolean result to server
4. Server issues time-bound presence token

**Privacy:** Raw coordinates never leave the device

#### Step 2: Uniqueness Check

1. Generate device fingerprint
2. Server creates poll-scoped tag
3. Prevents same person voting twice
4. Can't correlate across polls

### Poll-Scoped Pass

- Combines presence + uniqueness tokens
- Short-lived (expires when poll closes)
- Single-use per poll
- Enables registration into Semaphore group

### Anonymous Voting

1. Generate new Semaphore identity (per poll)
2. Register identity in poll's Merkle tree
3. Create ZK proof:
   - "I'm in the voter group"
   - "I haven't voted before"
   - "This is my vote signal"
4. Submit proof + vote to blockchain

### Tallying & Audit

- Off-chain service aggregates vote events
- Anyone can verify tally independently
- Public audit page shows:
  - Poll configuration
  - Boundary visualization
  - Smart contract addresses
  - Vote events & nullifiers
  - Anonymized pass records

## 🔧 Technology Stack

### Smart Contracts
- **Solidity 0.8.23**
- **Semaphore Protocol** - Zero-knowledge proofs
- **OpenZeppelin** - Security standards
- **Hardhat** - Development environment

### Backend Services
- **Node.js + Express** - API servers
- **SQLite** - Local data storage
- **Ethers.js** - Blockchain interaction

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Leaflet** - Map visualization
- **Turf.js** - Geospatial analysis
- **@semaphore-protocol** - ZK proof generation
- **@fingerprintjs** - Device identification

## 📊 Project Structure

```
OpenPoll/
├── contracts/              # Solidity smart contracts
│   ├── Poll.sol
│   ├── PollFactory.sol
│   ├── PollGroup.sol
│   └── SemaphoreVerifier.sol
├── verification-service/   # Eligibility attestation service
│   └── src/
│       ├── routes/         # API endpoints
│       └── utils/          # Crypto & database
├── tallying-service/       # Vote aggregation service
│   └── src/
│       └── server.js
├── frontend/               # React application
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── pages/          # Route pages
│       ├── hooks/          # Custom React hooks
│       └── utils/          # Helper functions
├── scripts/                # Deployment & utility scripts
│   ├── deploy.js
│   ├── seed-demo.js
│   └── verify.js           # Independent verifier
└── docs/                   # Documentation
```

## 🧪 Testing

```bash
# Compile contracts
npm run compile

# Run tests
npm run test

# Run independent verification
npm run verify -- --pollAddress 0x...
```

## 🎯 Demo

See [DEMO.md](./DEMO.md) for a complete demo script and talking points.

Quick demo:
1. Start all services: `npm run dev`
2. Create demo poll: `npm run seed-demo`
3. Open http://localhost:3000
4. Connect wallet
5. Navigate to poll and vote
6. View audit page

## 🔐 Security Considerations

### What's Secure
- ✅ Zero-knowledge proofs prevent identity linkage
- ✅ On-chain verification ensures integrity
- ✅ Nullifiers prevent double voting
- ✅ On-device geofencing protects location privacy

### Current Limitations (Hackathon Scope)
- ⚠️ Mock Semaphore verifier (use real one for production)
- ⚠️ Basic anti-spoofing (needs enhancement)
- ⚠️ Centralized verification service (should be decentralized)
- ⚠️ No government ID verification (needed for real elections)

## 🛣️ Roadmap

### Phase 1 (Complete) ✅
- Smart contract architecture
- Verification service
- On-device geofencing
- Basic UI

### Phase 2 (Complete) ✅
- Semaphore integration
- Poll-scoped passes
- Frontend voting flow
- Device fingerprinting

### Phase 3 (Complete) ✅
- Tallying service
- Audit page
- Map visualization
- Independent verifier

### Phase 4 (Complete) ✅
- UX polish
- Demo data
- Documentation
- Test scenarios

### Future Enhancements
- [ ] Real Semaphore proof generation
- [ ] Decentralized verification network
- [ ] Government ID integration
- [ ] Mobile app
- [ ] Advanced anti-spoofing
- [ ] Multi-chain support
- [ ] Quadratic voting
- [ ] Delegation mechanisms

## 📝 License

AGPL-3.0 License - see [LICENSE](./LICENSE) file for details

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines first.

## 📧 Contact

- GitHub: [@yourusername](https://github.com/yourusername)
- Email: your.email@example.com

## 🙏 Acknowledgments

- [Semaphore Protocol](https://semaphore.pse.dev/) by Privacy & Scaling Explorations
- [MACI](https://github.com/privacy-scaling-explorations/maci) for architectural inspiration
- [Turf.js](https://turfjs.org/) for geospatial analysis
- [FingerprintJS](https://fingerprintjs.com/) for device identification

---

**Built with ❤️ for the [Hackathon Name]**

*Making democracy more liquid, one poll at a time.*
