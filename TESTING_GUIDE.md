# OpenPoll Testing Guide

This guide walks you through testing the complete end-to-end flow of OpenPoll.

## Prerequisites

- All dependencies installed
- Hardhat node running
- Contracts deployed
- Frontend running
- Wallet connected

## Test Flow

### 1. Contract Tests

First, verify the smart contracts work correctly:

```bash
# Run all tests
npm test

# Run with gas reporting
REPORT_GAS=true npm test

# Run specific test
npx hardhat test test/OpenPoll.test.js
```

Expected results:
- ✓ Should create a poll with correct parameters
- ✓ Should allow users to join the poll
- ✓ Should not allow joining after poll ends
- ✓ Should allow creator to close poll after end time
- ✓ Should not allow non-creator to close poll
- ✓ Should return zero votes initially
- ✓ Factory validation tests pass

### 2. Manual End-to-End Testing

#### Step 1: Create a Poll

1. Open `http://localhost:3000`
2. Connect MetaMask with Hardhat test account
3. Click "Create New Poll"
4. Fill in:
   - Question: "What should we have for lunch?"
   - Option 1: "Pizza"
   - Option 2: "Tacos"
   - Option 3: "Salad"
   - Start: Now (or future time)
   - End: 1 hour from now
5. Click "Create Poll"
6. Approve transaction in MetaMask
7. Wait for confirmation
8. You should be redirected to home page with new poll

**Expected**: Poll appears in list with "Active" status

#### Step 2: Join Poll (First Voter)

1. Click on the poll you created
2. You should see poll details and voting interface
3. In browser console, verify: `localStorage.getItem('openpoll_identity')` shows an identity
4. Click "Join Poll" button
5. Approve transaction in MetaMask
6. Wait for confirmation

**Expected**: 
- "Join Poll" button changes to show options
- Identity commitment is displayed
- Message: "Select your choice"

#### Step 3: Cast Vote (First Voter)

1. Select an option (e.g., "Pizza")
2. Click "Cast Vote"
3. Wait for proof generation (10-30 seconds)
   - You should see: "Generating Proof..."
4. Approve transaction in MetaMask
5. Wait for confirmation

**Expected**:
- Vote is cast successfully
- Message: "✓ You have already voted in this poll"
- Results update to show 1 vote for selected option
- Total votes shows 1

#### Step 4: Test Double-Vote Prevention (Same Voter)

1. Refresh the page
2. Try to vote again

**Expected**:
- Interface shows: "✓ You have already voted in this poll"
- No voting options available
- Cannot cast another vote

#### Step 5: Vote with Second Account

1. In MetaMask, switch to a different Hardhat test account
2. Or import another test account from Hardhat output
3. Refresh the page
4. Follow Steps 2-3 to join and vote
5. Select a different option

**Expected**:
- Second vote is recorded
- Results show 2 total votes
- Distribution updates correctly

#### Step 6: Vote with Third Account

Repeat Step 5 with a third account to get more data.

**Expected**:
- Three votes recorded
- Percentages calculated correctly
- No errors in console

#### Step 7: Test Vote Without Joining

1. Switch to a new account (4th account)
2. Try to vote without clicking "Join Poll" first

**Expected**:
- Only "Join Poll" button is shown
- Voting options are not available

#### Step 8: Test Invalid Actions

1. **Try to join twice**: After joining, check localStorage - should prevent rejoin
2. **Wrong network**: Switch MetaMask to mainnet - should show connection error
3. **No wallet**: Disconnect wallet - should show "Connect wallet" message

### 3. Verify On-Chain Data

Using Hardhat console:

```bash
npx hardhat console --network localhost
```

```javascript
// Get factory
const factory = await ethers.getContractAt("OpenPollFactory", "<FACTORY_ADDRESS>");

// Get polls
const polls = await factory.getPolls();
console.log("Polls:", polls);

// Get first poll
const poll = await ethers.getContractAt("OpenPoll", polls[0]);

// Check results
const results = await poll.getResults();
console.log("Results:", results.map(r => r.toString()));

// Check total votes
const totalVotes = await poll.totalVotes();
console.log("Total Votes:", totalVotes.toString());

// Check poll info
const info = await poll.getPollInfo();
console.log("Question:", info[0]);
console.log("Options Count:", info[1].toString());
console.log("Total Votes:", info[4].toString());
```

### 4. Test Semaphore Identity Persistence

1. Vote with an account
2. Close browser tab
3. Reopen tab
4. Check `localStorage.getItem('openpoll_identity')`

**Expected**: Identity is preserved across sessions

### 5. Test Responsive Design

Test on different screen sizes:
- Desktop (1920x1080)
- Tablet (768x1024)
- Mobile (375x667)

**Expected**: All layouts work correctly

### 6. Test Poll Lifecycle

1. Create poll with start time in future

**Expected**: Poll shows "Upcoming" status

2. Wait for start time or modify timestamps in contract

**Expected**: Poll changes to "Active" status

3. Wait for end time or close poll manually

**Expected**: 
- Poll shows "Closed" status
- Voting is disabled
- Results remain visible

### 7. Performance Testing

Test proof generation time:

1. Open browser console
2. Start timer before clicking "Cast Vote"
3. Note time when transaction prompt appears

**Expected**: 
- Proof generation: 10-30 seconds (varies by device)
- No browser freeze
- Progress indicator shown

### 8. Browser Compatibility

Test in:
- Chrome/Brave
- Firefox
- Safari (if on Mac)

**Expected**: Works in all modern browsers

## Common Issues & Solutions

### Issue: "Hardhat node out of memory"

**Solution**:
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
npx hardhat node
```

### Issue: "Transaction reverted"

**Solution**:
- Check you've joined the poll first
- Verify you haven't voted already
- Check poll is active
- Ensure sufficient gas

### Issue: "Proof generation fails"

**Solution**:
- Check browser console for errors
- Verify Semaphore libraries loaded
- Try in incognito mode
- Clear localStorage and retry

### Issue: "Cannot read properties of undefined"

**Solution**:
- Ensure contracts are deployed
- Check `.env.local` has correct addresses
- Verify you're on correct network (localhost:8545)

### Issue: "Identity not found"

**Solution**:
- Check localStorage for `openpoll_identity`
- Generate new identity
- Ensure localStorage is enabled

## Success Criteria

All tests pass if:
- ✓ Polls can be created
- ✓ Multiple users can join polls
- ✓ Votes are cast successfully with ZK proofs
- ✓ Double voting is prevented
- ✓ Results update in real-time
- ✓ Identity persists across sessions
- ✓ No console errors
- ✓ UI is responsive
- ✓ All states handled correctly

## Automated Testing (Future)

Future additions:
- Playwright E2E tests
- Semaphore proof verification tests
- Gas optimization tests
- Load testing with many voters

## Reporting Issues

When reporting issues, include:
1. Steps to reproduce
2. Expected vs actual behavior
3. Browser console output
4. Network (localhost/sepolia)
5. Account address
6. Transaction hash (if applicable)

---

Happy testing! 🎉

