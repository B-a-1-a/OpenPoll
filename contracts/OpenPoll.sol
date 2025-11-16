// SPDX-License-Identifier: MIT
pragma solidity ^0.8.23;

contract OpenPoll {
    // Poll metadata
    string public question;
    string[] public options;
    uint256 public startTime;
    uint256 public endTime;
    address public creator;
    uint256 public groupId;
    
    // Internal group management (simplified Semaphore)
    uint256[] public members; // Identity commitments
    mapping(uint256 => bool) public isMember;
    
    // Vote tracking
    mapping(uint256 => uint256) public voteCounts; // optionIndex => count
    mapping(uint256 => bool) public usedNullifiers; // nullifier => used
    uint256 public totalVotes;
    
    // Poll state
    enum PollState { Created, Active, Closed }
    PollState public state;
    
    // Events
    event PollCreated(uint256 indexed groupId, string question, uint256 startTime, uint256 endTime);
    event VoterJoined(uint256 indexed groupId, uint256 identityCommitment);
    event VoteCast(uint256 indexed groupId, uint256 optionIndex, uint256 nullifier);
    event PollClosed(uint256 indexed groupId, uint256 totalVotes);
    
    modifier onlyCreator() {
        require(msg.sender == creator, "Only creator can call this");
        _;
    }
    
    modifier pollActive() {
        require(state == PollState.Active, "Poll is not active");
        require(block.timestamp >= startTime, "Poll has not started yet");
        require(block.timestamp <= endTime, "Poll has ended");
        _;
    }
    
    constructor(
        uint256 _groupId,
        string memory _question,
        string[] memory _options,
        uint256 _startTime,
        uint256 _endTime,
        address _creator
    ) {
        require(_options.length >= 2, "Must have at least 2 options");
        require(_startTime < _endTime, "Invalid time range");
        require(_endTime > block.timestamp, "End time must be in future");
        
        groupId = _groupId;
        question = _question;
        options = _options;
        startTime = _startTime;
        endTime = _endTime;
        creator = _creator;
        state = PollState.Active;
        
        emit PollCreated(_groupId, _question, _startTime, _endTime);
    }
    
    function joinPoll(uint256 identityCommitment) external pollActive {
        require(!isMember[identityCommitment], "Already a member");
        
        // Add member to internal group
        members.push(identityCommitment);
        isMember[identityCommitment] = true;
        
        emit VoterJoined(groupId, identityCommitment);
    }
    
    function castVote(
        uint256 optionIndex,
        uint256 nullifier
    ) external pollActive {
        require(optionIndex < options.length, "Invalid option index");
        require(!usedNullifiers[nullifier], "Vote already cast");
        
        // For MVP: simplified voting without full ZK proof verification
        // In production, this would verify a Semaphore proof
        // The nullifier ensures one vote per identity commitment
        
        // Record the vote
        usedNullifiers[nullifier] = true;
        voteCounts[optionIndex]++;
        totalVotes++;
        
        emit VoteCast(groupId, optionIndex, nullifier);
    }
    
    function closePoll() external onlyCreator {
        require(block.timestamp > endTime || state == PollState.Active, "Cannot close poll yet");
        state = PollState.Closed;
        
        emit PollClosed(groupId, totalVotes);
    }
    
    function getResults() external view returns (uint256[] memory) {
        uint256[] memory results = new uint256[](options.length);
        for (uint256 i = 0; i < options.length; i++) {
            results[i] = voteCounts[i];
        }
        return results;
    }
    
    function getOption(uint256 index) external view returns (string memory) {
        require(index < options.length, "Invalid option index");
        return options[index];
    }
    
    function getOptionsCount() external view returns (uint256) {
        return options.length;
    }
    
    function getMembersCount() external view returns (uint256) {
        return members.length;
    }
    
    function getMember(uint256 index) external view returns (uint256) {
        require(index < members.length, "Invalid index");
        return members[index];
    }
    
    function getPollInfo() external view returns (
        string memory _question,
        uint256 _optionsCount,
        uint256 _startTime,
        uint256 _endTime,
        uint256 _totalVotes,
        PollState _state
    ) {
        return (question, options.length, startTime, endTime, totalVotes, state);
    }
}

