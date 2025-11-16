// SPDX-License-Identifier: AGPL-3.0
pragma solidity ^0.8.23;

import "@semaphore-protocol/contracts/interfaces/ISemaphoreVerifier.sol";
import "./PollGroup.sol";

/**
 * @title Poll
 * @dev Represents a single poll with anonymous voting via Semaphore
 */
contract Poll {
    // Poll metadata
    string public question;
    string[] public options;
    uint256 public startTime;
    uint256 public endTime;
    string public boundaryDataHash; // IPFS hash of GeoJSON boundary data
    
    // Reference to the poll's Semaphore group
    PollGroup public pollGroup;
    
    // Semaphore verifier
    ISemaphoreVerifier public verifier;
    
    // Poll ID (derived from contract address)
    string public pollId;
    
    // Vote signals (hashed votes)
    bytes32[] public voteSignals;
    
    // Mapping to prevent double voting (nullifier -> used)
    mapping(uint256 => bool) public nullifiers;
    
    // Vote count
    uint256 public totalVotes;
    
    // Poll state
    bool public isFinalized;
    
    // Events
    event VoteCasted(bytes32 indexed signal, uint256 timestamp, uint256 nullifierHash);
    event PollFinalized(uint256 timestamp, uint256 totalVotes);
    
    /**
     * @dev Constructor
     */
    constructor(
        string memory _question,
        string[] memory _options,
        uint256 _startTime,
        uint256 _endTime,
        string memory _boundaryDataHash,
        address _verifier,
        address _pollGroupAddress
    ) {
        require(_options.length >= 2, "Poll must have at least 2 options");
        require(_startTime < _endTime, "Invalid time range");
        require(_endTime > block.timestamp, "End time must be in future");
        
        question = _question;
        options = _options;
        startTime = _startTime;
        endTime = _endTime;
        boundaryDataHash = _boundaryDataHash;
        verifier = ISemaphoreVerifier(_verifier);
        pollGroup = PollGroup(_pollGroupAddress);
        
        // Set poll ID as string representation of address
        pollId = addressToString(address(this));
    }

    /**
     * @dev Cast a vote using a Semaphore proof
     * @param signal The vote signal (hash of chosen option)
     * @param merkleTreeDepth The depth of the Merkle tree
     * @param merkleTreeRoot The root of the Merkle tree
     * @param nullifierHash The nullifier hash to prevent double voting
     * @param proof The Semaphore proof
     */
    function castVote(
        bytes32 signal,
        uint256 merkleTreeDepth,
        uint256 merkleTreeRoot,
        uint256 nullifierHash,
        uint256[8] calldata proof
    ) external {
        require(block.timestamp >= startTime, "Poll has not started");
        require(block.timestamp <= endTime, "Poll has ended");
        require(!isFinalized, "Poll is finalized");
        require(!nullifiers[nullifierHash], "Vote already cast with this identity");
        
        // Verify the Merkle root matches the poll group's current root
        require(merkleTreeRoot == pollGroup.getMerkleRoot(), "Invalid Merkle root");
        
        // The external nullifier should be the poll address to scope votes to this poll
        uint256 externalNullifier = uint256(uint160(address(this)));
        
        // Verify the Semaphore proof
        verifier.verifyProof(
            merkleTreeRoot,
            nullifierHash,
            uint256(signal),
            externalNullifier,
            proof,
            merkleTreeDepth
        );
        
        // Mark nullifier as used
        nullifiers[nullifierHash] = true;
        
        // Store vote signal
        voteSignals.push(signal);
        totalVotes++;
        
        emit VoteCasted(signal, block.timestamp, nullifierHash);
    }

    /**
     * @dev Finalize the poll (can only be called after end time)
     */
    function finalizePoll() external {
        require(block.timestamp > endTime, "Poll has not ended yet");
        require(!isFinalized, "Poll already finalized");
        
        isFinalized = true;
        emit PollFinalized(block.timestamp, totalVotes);
    }

    /**
     * @dev Get all vote signals (for tallying)
     */
    function getAllVoteSignals() external view returns (bytes32[] memory) {
        return voteSignals;
    }

    /**
     * @dev Get number of options
     */
    function getOptionsCount() external view returns (uint256) {
        return options.length;
    }

    /**
     * @dev Get option by index
     */
    function getOption(uint256 index) external view returns (string memory) {
        require(index < options.length, "Invalid option index");
        return options[index];
    }

    /**
     * @dev Check if poll is active
     */
    function isActive() external view returns (bool) {
        return block.timestamp >= startTime && 
               block.timestamp <= endTime && 
               !isFinalized;
    }

    /**
     * @dev Convert address to string
     */
    function addressToString(address _addr) internal pure returns (string memory) {
        bytes32 value = bytes32(uint256(uint160(_addr)));
        bytes memory alphabet = "0123456789abcdef";
        bytes memory str = new bytes(42);
        str[0] = '0';
        str[1] = 'x';
        for (uint256 i = 0; i < 20; i++) {
            str[2 + i * 2] = alphabet[uint8(value[i + 12] >> 4)];
            str[3 + i * 2] = alphabet[uint8(value[i + 12] & 0x0f)];
        }
        return string(str);
    }
}

