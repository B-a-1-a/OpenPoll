# OpenPoll Setup Checklist

Use this checklist to verify your OpenPoll installation is complete and ready to use.

## ✅ Prerequisites

- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Git installed (`git --version`)
- [ ] MetaMask browser extension installed

## ✅ Installation

- [ ] Repository cloned
- [ ] Root dependencies installed (`npm install`)
- [ ] Frontend dependencies installed (`cd frontend && npm install`)
- [ ] No installation errors

## ✅ Contract Setup

- [ ] Hardhat node running in Terminal 1
- [ ] Contracts compiled successfully
- [ ] Contracts deployed to localhost
- [ ] Deployment addresses saved (check `deployments/localhost-latest.json`)
- [ ] Factory address noted
- [ ] Semaphore address noted

## ✅ Frontend Configuration

- [ ] `frontend/.env.local` file created
- [ ] `NEXT_PUBLIC_FACTORY_ADDRESS` set
- [ ] `NEXT_PUBLIC_SEMAPHORE_ADDRESS` set
- [ ] `NEXT_PUBLIC_CHAIN_ID=31337` set
- [ ] `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545` set
- [ ] Contract addresses file exists at `frontend/lib/contracts/addresses.json`

## ✅ Frontend Running

- [ ] Frontend dev server started (`npm run dev` in frontend directory)
- [ ] No compilation errors
- [ ] App accessible at `http://localhost:3000`
- [ ] Page loads without errors
- [ ] Browser console has no critical errors

## ✅ MetaMask Configuration

- [ ] Hardhat Local network added to MetaMask
- [ ] Network details correct (Chain ID: 31337, RPC: http://127.0.0.1:8545)
- [ ] At least one test account imported from Hardhat
- [ ] Account has test ETH balance
- [ ] Connected to correct network

## ✅ Basic Functionality Tests

### Poll Creation
- [ ] "Create New Poll" button visible
- [ ] Can navigate to create page
- [ ] Form fields work correctly
- [ ] Can add/remove options
- [ ] Date pickers functional
- [ ] Connect wallet button works
- [ ] Can submit poll creation transaction
- [ ] Transaction confirms in MetaMask
- [ ] Poll appears on homepage after creation

### Poll Viewing
- [ ] Poll list loads on homepage
- [ ] Can click poll to view details
- [ ] Poll details page shows correct information
- [ ] Options display correctly
- [ ] Status badge shows correct state
- [ ] Results section visible

### Voting Flow
- [ ] "Join Poll" button appears when viewing active poll
- [ ] Identity commitment generated (check browser console)
- [ ] Can join poll successfully
- [ ] Voting options appear after joining
- [ ] Can select an option
- [ ] "Cast Vote" button enabled
- [ ] Proof generation starts (shows "Generating Proof...")
- [ ] Proof generation completes (10-30 seconds)
- [ ] Vote transaction submits
- [ ] Vote confirms
- [ ] Success message shows
- [ ] Results update with new vote

### Double-Vote Prevention
- [ ] After voting, shows "already voted" message
- [ ] Cannot vote again with same account
- [ ] Can vote with different account
- [ ] Each account can only vote once

## ✅ Advanced Checks

### Identity Persistence
- [ ] Identity stored in localStorage (`openpoll_identity` key exists)
- [ ] Identity persists after page refresh
- [ ] Same identity used across sessions

### State Management
- [ ] Poll memberships tracked in localStorage (`openpoll-storage` key)
- [ ] Vote records persist
- [ ] State doesn't break between polls

### Multiple Accounts
- [ ] Can switch accounts in MetaMask
- [ ] Each account has independent state
- [ ] Multiple accounts can vote on same poll
- [ ] Vote counts sum correctly

### UI/UX
- [ ] Responsive design works on mobile
- [ ] Dark mode displays correctly (if system preference set)
- [ ] Loading states show appropriately
- [ ] Error messages clear and helpful
- [ ] Transaction confirmations user-friendly

## ✅ Contract Verification

Run in Hardhat console:
```javascript
const factory = await ethers.getContractAt("OpenPollFactory", "<ADDRESS>");
const polls = await factory.getPolls();
console.log("✅ Polls:", polls.length);
```

Should return number of created polls.

## 🐛 Common Issues

If something doesn't work:

1. **Check Hardhat node is running** - Should show blocks being mined
2. **Verify contract addresses** - Match deployment output
3. **Check MetaMask network** - Should be on Hardhat Local (31337)
4. **Clear MetaMask activity** - Settings → Advanced → Clear Activity
5. **Check browser console** - Look for error messages
6. **Restart frontend** - Ctrl+C and `npm run dev` again
7. **Increase Node memory** - `export NODE_OPTIONS="--max-old-space-size=4096"`

## 📚 Next Steps

Once all items are checked:

1. ✅ Read [README.md](./README.md) for full documentation
2. ✅ Follow [TESTING_GUIDE.md](./TESTING_GUIDE.md) for comprehensive testing
3. ✅ Review [OpenPollPlan.md](./OpenPollPlan.md) for project roadmap
4. ✅ Start building and experimenting!

## 🎉 Success!

If all items are checked, congratulations! Your OpenPoll installation is complete and working.

You can now:
- Create polls with custom questions and options
- Vote anonymously using zero-knowledge proofs
- View real-time results
- Verify everything on-chain

Happy polling! 🗳️✨

