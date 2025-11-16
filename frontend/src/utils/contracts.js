import { ethers } from 'ethers';

// Contract ABIs (simplified for hackathon - in production, import full ABIs)
const POLL_FACTORY_ABI = [
  "function createPoll(string calldata question, string[] calldata options, uint256 startTime, uint256 endTime, string calldata boundaryDataHash) external returns (address, address)",
  "function getAllPolls() external view returns (address[] memory)",
  "function getPollMetadata(address pollAddress) external view returns (tuple(address pollAddress, address pollGroupAddress, address creator, uint256 createdAt, uint256 groupId, bool exists))"
];

const POLL_ABI = [
  "function question() external view returns (string memory)",
  "function options(uint256) external view returns (string memory)",
  "function getOptionsCount() external view returns (uint256)",
  "function startTime() external view returns (uint256)",
  "function endTime() external view returns (uint256)",
  "function boundaryDataHash() external view returns (string memory)",
  "function isActive() external view returns (bool)",
  "function totalVotes() external view returns (uint256)",
  "function isFinalized() external view returns (bool)",
  "function pollGroup() external view returns (address)",
  "function castVote(bytes32 signal, uint256 merkleTreeDepth, uint256 merkleTreeRoot, uint256 nullifierHash, uint256[8] calldata proof) external",
  "function getAllVoteSignals() external view returns (bytes32[] memory)",
  "event VoteCasted(bytes32 indexed signal, uint256 timestamp, uint256 nullifierHash)"
];

const POLL_GROUP_ABI = [
  "function registerVoter(uint256 identityCommitment, tuple(address userAddress, string pollId, string passId, bool presencePassed, bool uniquenessPassed, uint256 issuedAt, uint256 expiresAt) pollPass, bytes calldata signature) external",
  "function getMerkleRoot() external view returns (uint256)",
  "function getMerkleTreeDepth() external view returns (uint256)",
  "event VoterRegistered(uint256 indexed identityCommitment, string passId)"
];

/**
 * Get contract instance
 */
export function getContract(address, abi, signerOrProvider) {
  return new ethers.Contract(address, abi, signerOrProvider);
}

/**
 * Get PollFactory contract
 */
export function getPollFactory(address, signerOrProvider) {
  return getContract(address, POLL_FACTORY_ABI, signerOrProvider);
}

/**
 * Get Poll contract
 */
export function getPoll(address, signerOrProvider) {
  return getContract(address, POLL_ABI, signerOrProvider);
}

/**
 * Get PollGroup contract
 */
export function getPollGroup(address, signerOrProvider) {
  return getContract(address, POLL_GROUP_ABI, signerOrProvider);
}

/**
 * Load deployment addresses
 */
export async function loadDeploymentAddresses() {
  try {
    const response = await fetch('/deployments/latest.json');
    const deployment = await response.json();
    return deployment.contracts;
  } catch (error) {
    console.error('Error loading deployment addresses:', error);
    // Return mock addresses for development
    return {
      PollFactory: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      SemaphoreVerifier: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512',
      VerificationService: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
    };
  }
}

/**
 * Parse poll data from contract
 */
export async function parsePollData(pollContract) {
  const [question, startTime, endTime, boundaryHash, isActive, totalVotes, isFinalized, optionsCount] = await Promise.all([
    pollContract.question(),
    pollContract.startTime(),
    pollContract.endTime(),
    pollContract.boundaryDataHash(),
    pollContract.isActive(),
    pollContract.totalVotes(),
    pollContract.isFinalized(),
    pollContract.getOptionsCount()
  ]);

  const options = [];
  for (let i = 0; i < optionsCount; i++) {
    options.push(await pollContract.options(i));
  }

  return {
    question,
    options,
    startTime: Number(startTime),
    endTime: Number(endTime),
    boundaryHash,
    isActive,
    totalVotes: Number(totalVotes),
    isFinalized,
    optionsCount: Number(optionsCount)
  };
}

