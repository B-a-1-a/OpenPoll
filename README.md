# OpenPoll

Decentralized Polling Platform with Zero-Knowledge Proofs - making democracy more liquid and private.

## Overview

OpenPoll is an anonymous, verifiable polling system powered by [Semaphore](https://semaphore.pse.dev/) zero-knowledge proofs. It enables:

- **Anonymous Voting**: Votes are cast using zero-knowledge proofs that hide voter identity
- **One Person, One Vote**: Cryptographic nullifiers prevent double voting
- **Public Verification**: Results are tamper-evident and independently verifiable on-chain
- **Privacy by Design**: No personal data is stored; only eligibility is proven

## Architecture

### Smart Contracts (Hardhat + Semaphore)
- `OpenPollFactory.sol` - Creates and manages polls
- `OpenPoll.sol` - Individual poll contract with Semaphore group integration
- Each poll maintains its own Semaphore group for anonymous voting

### Frontend (Next.js 14)
- Poll creation portal for officials
- Anonymous voting interface with Semaphore proof generation
- Real-time results display
- Wallet connection via RainbowKit

### Semaphore Integration
- Voters generate identity commitments (stored locally)
- Identities join poll Semaphore groups (eligibility pass)
- Votes are cast as signals with ZK proofs
- Nullifiers enforce one-vote-per-identity

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd OpenPoll
```

2. **Install contract dependencies**
```bash
npm install
```

3. **Install frontend dependencies**
```bash
cd frontend
npm install
cd ..
```

### Running Locally

#### 1. Start Hardhat Node

In terminal 1:
```bash
npx hardhat node
```

This will start a local Ethereum node on `http://127.0.0.1:8545` with test accounts.

#### 2. Deploy Contracts

In terminal 2:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

This will:
- Deploy Semaphore contracts
- Deploy OpenPollFactory
- Save contract addresses to `frontend/lib/contracts/addresses.json`

**Important**: Copy the output addresses and create `frontend/.env.local`:

```env
NEXT_PUBLIC_FACTORY_ADDRESS=<factory_address_from_output>
NEXT_PUBLIC_SEMAPHORE_ADDRESS=<semaphore_address_from_output>
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
```

#### 3. (Optional) Create Demo Poll

```bash
npx hardhat run scripts/demo-poll.js --network localhost
```

#### 4. Start Frontend

In terminal 3:
```bash
cd frontend
npm run dev
```

The app will be available at `http://localhost:3000`

#### 5. Connect Wallet

1. Open MetaMask
2. Add network: Localhost 8545 (Chain ID: 31337)
3. Import one of the Hardhat test accounts using the private key shown in terminal 1
4. Connect wallet in the app

### Testing

Run contract tests:
```bash
npm test
```

Run specific test file:
```bash
npx hardhat test test/OpenPoll.test.js
```

### Memory Optimization

If you encounter memory issues with Hardhat:

1. **Increase Node memory**:
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
```

2. **Clean cache**:
```bash
npx hardhat clean
```

3. **Use minimal test files** during development

## Usage

### Creating a Poll

1. Connect your wallet
2. Click "Create New Poll"
3. Enter question and at least 2 options
4. Set start and end dates
5. Submit transaction
6. Poll is now live!

### Voting Anonymously

1. Navigate to a poll
2. Connect your wallet
3. **Join Poll**: Add your identity commitment to the Semaphore group (one-time)
4. Select your choice
5. **Cast Vote**: Generate ZK proof (takes ~10-30 seconds) and submit
6. Your vote is recorded anonymously!

The system will:
- Generate a Semaphore identity (stored in browser localStorage)
- Create a zero-knowledge proof that you're eligible without revealing your identity
- Use a nullifier to prevent double voting
- Record your vote on-chain anonymously

### Viewing Results

Results update in real-time and show:
- Vote counts per option
- Percentage distribution
- Total participation

## Project Structure

```
/contracts          - Solidity smart contracts
  OpenPoll.sol      - Individual poll with Semaphore integration
  OpenPollFactory.sol - Factory for creating polls
/scripts            - Deployment and demo scripts
/test               - Contract tests
/frontend           - Next.js application
  /app              - Pages (App Router)
    page.tsx        - Homepage with poll list
    create/         - Poll creation
    poll/[id]/      - Poll detail and voting
  /components       - React components
    Navbar.tsx      - Navigation
    PollCard.tsx    - Poll preview card
    VoteInterface.tsx - Voting UI with Semaphore
  /lib              - Utilities and integrations
    semaphore.ts    - Identity and proof generation
    contracts/      - Contract ABIs and hooks
    utils.ts        - Helper functions
    store.ts        - Client-side state
```

## How It Works

### Anonymous Voting Flow

1. **Identity Generation**: Users generate a Semaphore identity (public commitment + private key)
2. **Join Poll**: Users add their commitment to the poll's Semaphore group
3. **Vote**: 
   - User selects option
   - Generate ZK proof: "I'm a member of this group" + signal (vote)
   - Proof includes nullifier (prevents double voting)
   - Submit transaction with proof
4. **Verification**: Contract verifies proof and records vote
5. **Privacy**: No one can link the vote to the voter

### Key Features

- **Zero-Knowledge**: Votes are anonymous but verifiable
- **No Double Voting**: Nullifiers are tracked per poll
- **Local Identity**: Identity stored in browser (no server)
- **Real-time Results**: Live vote counts
- **Tamper-Evident**: All data on blockchain

## Deployment to Testnet

### Sepolia Testnet

1. **Get Sepolia ETH**: Use a faucet like https://sepoliafaucet.com/

2. **Configure environment**:
Create `.env` in project root:
```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key
```

3. **Deploy**:
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

4. **Update frontend**: Use Sepolia addresses in `frontend/.env.local`

## Security Considerations

- Identity commitments are stored locally - users should back them up for multi-device access
- Semaphore proofs are computationally intensive (~10-30 seconds)
- Smart contracts use OpenZeppelin standards where applicable
- Factory pattern prevents unauthorized poll creation

## Future Enhancements

- Location-based eligibility (geo-fencing)
- Multi-device identity sync
- Credential reuse across polls
- Advanced audit tools
- Delegation and weighted voting
- Mobile app

## Tech Stack

- **Smart Contracts**: Solidity 0.8.23, Hardhat
- **ZK Proofs**: Semaphore Protocol
- **Frontend**: Next.js 14, React, TypeScript
- **Web3**: Wagmi, Viem, RainbowKit
- **Styling**: Tailwind CSS
- **State**: Zustand

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please open an issue or PR.

## Support

For issues or questions, please open a GitHub issue.

---

Built with ❤️ for transparent, private, and verifiable voting.
