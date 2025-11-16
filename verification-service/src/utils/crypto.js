const { ethers } = require('ethers');
const crypto = require('crypto');

// Create a wallet from the private key in env
const getSignerWallet = () => {
  const privateKey = process.env.SIGNING_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error('SIGNING_PRIVATE_KEY not set in environment');
  }
  return new ethers.Wallet(privateKey);
};

// Sign an EIP-712 message
const signEIP712Message = async (domain, types, message) => {
  const wallet = getSignerWallet();
  return await wallet.signTypedData(domain, types, message);
};

// Verify an EIP-712 signature
const verifyEIP712Signature = (domain, types, message, signature) => {
  try {
    const recoveredAddress = ethers.verifyTypedData(domain, types, message, signature);
    return recoveredAddress;
  } catch (error) {
    return null;
  }
};

// Hash a value with salt
const hashWithSalt = (value, salt) => {
  return crypto.createHash('sha256').update(value + salt).digest('hex');
};

// Derive a poll-scoped tag from a base hash
const derivePollScopedTag = (baseHash, pollId) => {
  return crypto.createHash('sha256').update(baseHash + pollId).digest('hex');
};

module.exports = {
  getSignerWallet,
  signEIP712Message,
  verifyEIP712Signature,
  hashWithSalt,
  derivePollScopedTag
};

