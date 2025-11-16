# OpenPoll Quick Start Guide

Get OpenPoll running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- Git installed

## Quick Setup

### 1. Install Dependencies

```bash
# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..
```

### 2. Start Local Blockchain

Terminal 1:
```bash
npx hardhat node
```

Keep this running! You'll see test accounts with private keys.

### 3. Deploy & Configure (Automated!)

Terminal 2:
```bash
npm run setup
```

This single command will:
- ✅ Deploy all contracts
- ✅ Extract the factory address
- ✅ Create `frontend/.env.local` automatically

No manual copying needed! 🎉

#### Alternative: Manual Steps

If you prefer to do it manually:

```bash
# Deploy
npx hardhat run scripts/deploy.js --network localhost

# Then create frontend/.env.local with the factory address from output
```

### 4. Start Frontend

Terminal 3:
```bash
cd frontend
npm install  # First time only
npm run dev
```

### 5. Setup MetaMask

1. Open MetaMask
2. Add Network:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 31337
   - Currency Symbol: ETH

3. Import Account:
   - Copy a private key from Terminal 1
   - Import into MetaMask

### 6. Use the App!

1. Open http://localhost:3000
2. Connect wallet
3. Create a poll
4. Join and vote!

## Test with Multiple Accounts

To test voting with multiple users:

1. Import 2-3 more accounts from Terminal 1
2. Switch between accounts in MetaMask
3. Each account can join and vote once

## Troubleshooting

**MetaMask shows wrong nonce?**
- Settings → Advanced → Clear Activity Tab Data

**Contracts not found?**
- Check `.env.local` addresses match deployment output
- Restart frontend

**Out of memory?**
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
```

## What's Next?

- Read [README.md](./README.md) for full documentation
- Follow [TESTING_GUIDE.md](./TESTING_GUIDE.md) for complete testing
- Check [OpenPollPlan.md](./OpenPollPlan.md) for project details

## Demo Poll

Create a demo poll automatically:
```bash
npx hardhat run scripts/demo-poll.js --network localhost
```

---

Enjoy building with OpenPoll! 🗳️

