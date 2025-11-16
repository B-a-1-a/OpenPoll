// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

import "./OpenPoll.sol";

contract OpenPollFactory {
    // Poll tracking
    address[] public polls;
    mapping(address => bool) public isPoll;
    uint256 private nextGroupId;
    
    // Events
    event PollCreated(
        address indexed pollAddress,
        uint256 indexed groupId,
        address indexed creator,
        string question,
        uint256 startTime,
        uint256 endTime
    );
    
    constructor() {
        nextGroupId = 1;
    }
    
    function createPoll(
        string memory question,
        string[] memory options,
        uint256 startTime,
        uint256 endTime
    ) external returns (address) {
        require(options.length >= 2, "Must have at least 2 options");
        require(startTime < endTime, "Invalid time range");
        require(endTime > block.timestamp, "End time must be in future");
        
        // Create new group ID for this poll
        uint256 groupId = nextGroupId++;
        
        // Deploy new poll contract
        OpenPoll poll = new OpenPoll(
            groupId,
            question,
            options,
            startTime,
            endTime,
            msg.sender
        );
        
        address pollAddress = address(poll);
        
        // Track the poll
        polls.push(pollAddress);
        isPoll[pollAddress] = true;
        
        emit PollCreated(pollAddress, groupId, msg.sender, question, startTime, endTime);
        
        return pollAddress;
    }
    
    function getPollsCount() external view returns (uint256) {
        return polls.length;
    }
    
    function getPolls() external view returns (address[] memory) {
        return polls;
    }
    
    function getPoll(uint256 index) external view returns (address) {
        require(index < polls.length, "Invalid index");
        return polls[index];
    }
}

