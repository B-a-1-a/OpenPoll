// SPDX-License-Identifier: AGPL-3.0
pragma solidity ^0.8.23;

import "./Poll.sol";
import "./PollGroup.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PollFactory
 * @dev Factory contract for creating new polls with their associated Semaphore groups
 */
contract PollFactory is Ownable {
    // Address of the Semaphore verifier contract
    address public semaphoreVerifier;
    
    // Address of the trusted verification service
    address public verificationService;
    
    // Counter for unique group IDs
    uint256 private nextGroupId = 1;
    
    // Array of all created polls
    address[] public allPolls;
    
    // Mapping from poll address to poll metadata
    mapping(address => PollMetadata) public pollMetadata;
    
    // Events
    event PollCreated(
        address indexed pollAddress,
        address indexed pollGroupAddress,
        string question,
        uint256 startTime,
        uint256 endTime,
        address indexed creator
    );
    
    event VerificationServiceUpdated(address indexed newService);
    event SemaphoreVerifierUpdated(address indexed newVerifier);
    
    struct PollMetadata {
        address pollAddress;
        address pollGroupAddress;
        address creator;
        uint256 createdAt;
        uint256 groupId;
        bool exists;
    }
    
    /**
     * @dev Constructor
     * @param _semaphoreVerifier Address of the Semaphore verifier contract
     * @param _verificationService Address of the trusted verification service
     */
    constructor(address _semaphoreVerifier, address _verificationService) Ownable(msg.sender) {
        require(_semaphoreVerifier != address(0), "Invalid verifier address");
        require(_verificationService != address(0), "Invalid verification service address");
        
        semaphoreVerifier = _semaphoreVerifier;
        verificationService = _verificationService;
    }

    /**
     * @dev Create a new poll with its associated Semaphore group
     * @param question The poll question
     * @param options Array of poll options
     * @param startTime When the poll opens
     * @param endTime When the poll closes
     * @param boundaryDataHash IPFS hash of the GeoJSON boundary data
     */
    function createPoll(
        string calldata question,
        string[] calldata options,
        uint256 startTime,
        uint256 endTime,
        string calldata boundaryDataHash
    ) external returns (address pollAddress, address pollGroupAddress) {
        require(options.length >= 2, "Must have at least 2 options");
        require(startTime < endTime, "Invalid time range");
        require(bytes(boundaryDataHash).length > 0, "Boundary data hash required");
        
        // Generate unique group ID
        uint256 groupId = nextGroupId++;
        
        // First, create the PollGroup with a placeholder poll ID
        // We'll update it after we know the Poll address
        PollGroup pollGroup = new PollGroup(
            "", // Temporary empty pollId
            groupId,
            verificationService
        );
        
        pollGroupAddress = address(pollGroup);
        
        // Create the Poll contract
        Poll poll = new Poll(
            question,
            options,
            startTime,
            endTime,
            boundaryDataHash,
            semaphoreVerifier,
            pollGroupAddress
        );
        
        pollAddress = address(poll);
        
        // Update the PollGroup with the actual poll ID (the poll address as string)
        // Note: In a production system, we'd need to add a function to update this
        // For now, the pollId in PollGroup will be empty but the Poll contract has the correct one
        
        // Store metadata
        pollMetadata[pollAddress] = PollMetadata({
            pollAddress: pollAddress,
            pollGroupAddress: pollGroupAddress,
            creator: msg.sender,
            createdAt: block.timestamp,
            groupId: groupId,
            exists: true
        });
        
        allPolls.push(pollAddress);
        
        emit PollCreated(
            pollAddress,
            pollGroupAddress,
            question,
            startTime,
            endTime,
            msg.sender
        );
        
        return (pollAddress, pollGroupAddress);
    }

    /**
     * @dev Get total number of polls created
     */
    function getPollCount() external view returns (uint256) {
        return allPolls.length;
    }

    /**
     * @dev Get poll address by index
     */
    function getPollByIndex(uint256 index) external view returns (address) {
        require(index < allPolls.length, "Index out of bounds");
        return allPolls[index];
    }

    /**
     * @dev Get all poll addresses
     */
    function getAllPolls() external view returns (address[] memory) {
        return allPolls;
    }

    /**
     * @dev Get metadata for a poll
     */
    function getPollMetadata(address pollAddress) external view returns (PollMetadata memory) {
        require(pollMetadata[pollAddress].exists, "Poll does not exist");
        return pollMetadata[pollAddress];
    }

    /**
     * @dev Update the verification service address
     */
    function updateVerificationService(address _newService) external onlyOwner {
        require(_newService != address(0), "Invalid address");
        verificationService = _newService;
        emit VerificationServiceUpdated(_newService);
    }

    /**
     * @dev Update the Semaphore verifier address
     */
    function updateSemaphoreVerifier(address _newVerifier) external onlyOwner {
        require(_newVerifier != address(0), "Invalid address");
        semaphoreVerifier = _newVerifier;
        emit SemaphoreVerifierUpdated(_newVerifier);
    }
}

