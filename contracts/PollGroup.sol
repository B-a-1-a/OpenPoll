// SPDX-License-Identifier: AGPL-3.0
pragma solidity ^0.8.23;

import "@semaphore-protocol/contracts/base/SemaphoreGroups.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PollGroup
 * @dev Manages the Semaphore anonymity set for a single poll
 * Each poll has its own independent group to prevent cross-poll linkability
 */
contract PollGroup is SemaphoreGroups, Ownable {
    // Domain separator for EIP-712 poll pass verification
    bytes32 public constant POLL_PASS_TYPEHASH = keccak256(
        "PollPass(address userAddress,string pollId,string passId,bool presencePassed,bool uniquenessPassed,uint256 issuedAt,uint256 expiresAt)"
    );

    bytes32 public immutable DOMAIN_SEPARATOR;
    
    // The poll ID this group belongs to
    string public pollId;
    
    // Address of the trusted verification service
    address public verificationService;
    
    // The Semaphore group ID for this poll
    uint256 public groupId;
    
    // Mapping to track used poll pass IDs (prevent replay)
    mapping(bytes32 => bool) public usedPassIds;
    
    // Mapping to track registered identity commitments
    mapping(uint256 => bool) public registeredCommitments;
    
    event VoterRegistered(uint256 indexed identityCommitment, string passId);
    event VerificationServiceUpdated(address indexed newService);

    /**
     * @dev Constructor
     * @param _pollId The poll ID this group belongs to
     * @param _groupId The Semaphore group ID
     * @param _verificationService Address of the trusted verification service
     */
    constructor(
        string memory _pollId,
        uint256 _groupId,
        address _verificationService
    ) Ownable(msg.sender) {
        pollId = _pollId;
        groupId = _groupId;
        verificationService = _verificationService;
        
        // Create the Semaphore group
        _createGroup(groupId, address(this));
        
        // Set up EIP-712 domain separator
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                keccak256("EIP712Domain(string name,string version,uint256 chainId)"),
                keccak256(bytes("OpenPoll Poll Pass")),
                keccak256(bytes("1")),
                block.chainid
            )
        );
    }

    /**
     * @dev Register a voter into the poll's Semaphore group
     * @param identityCommitment The Semaphore identity commitment
     * @param pollPass The poll pass data
     * @param signature The signature from the verification service
     */
    function registerVoter(
        uint256 identityCommitment,
        PollPassData calldata pollPass,
        bytes calldata signature
    ) external {
        // Verify identity commitment is not already registered
        require(!registeredCommitments[identityCommitment], "Identity already registered");
        
        // Verify poll pass is for this poll
        require(
            keccak256(bytes(pollPass.pollId)) == keccak256(bytes(pollId)),
            "Poll pass is for a different poll"
        );
        
        // Verify poll pass is not expired
        require(block.timestamp <= pollPass.expiresAt, "Poll pass has expired");
        
        // Verify user address matches caller
        require(pollPass.userAddress == msg.sender, "Poll pass not issued to caller");
        
        // Create pass ID hash to check for reuse
        bytes32 passIdHash = keccak256(bytes(pollPass.passId));
        require(!usedPassIds[passIdHash], "Poll pass already used");
        
        // Verify both checks passed
        require(pollPass.presencePassed, "Presence check not passed");
        require(pollPass.uniquenessPassed, "Uniqueness check not passed");
        
        // Verify signature
        bytes32 structHash = keccak256(
            abi.encode(
                POLL_PASS_TYPEHASH,
                pollPass.userAddress,
                keccak256(bytes(pollPass.pollId)),
                keccak256(bytes(pollPass.passId)),
                pollPass.presencePassed,
                pollPass.uniquenessPassed,
                pollPass.issuedAt,
                pollPass.expiresAt
            )
        );
        
        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );
        
        address signer = recoverSigner(digest, signature);
        require(signer == verificationService, "Invalid signature");
        
        // Mark pass as used
        usedPassIds[passIdHash] = true;
        
        // Mark commitment as registered
        registeredCommitments[identityCommitment] = true;
        
        // Add member to Semaphore group
        _addMember(groupId, identityCommitment);
        
        emit VoterRegistered(identityCommitment, pollPass.passId);
    }

    /**
     * @dev Recover the signer address from a signature
     */
    function recoverSigner(bytes32 digest, bytes memory signature) internal pure returns (address) {
        require(signature.length == 65, "Invalid signature length");
        
        bytes32 r;
        bytes32 s;
        uint8 v;
        
        assembly {
            r := mload(add(signature, 32))
            s := mload(add(signature, 64))
            v := byte(0, mload(add(signature, 96)))
        }
        
        if (v < 27) {
            v += 27;
        }
        
        require(v == 27 || v == 28, "Invalid signature v value");
        
        return ecrecover(digest, v, r, s);
    }

    /**
     * @dev Update the verification service address (only owner)
     */
    function updateVerificationService(address _newService) external onlyOwner {
        require(_newService != address(0), "Invalid address");
        verificationService = _newService;
        emit VerificationServiceUpdated(_newService);
    }

    /**
     * @dev Get the current Merkle root of the group
     */
    function getMerkleRoot() external view returns (uint256) {
        return getMerkleTreeRoot(groupId);
    }

    /**
     * @dev Get the depth of the Merkle tree
     */
    function getMerkleTreeDepth() external view returns (uint256) {
        return getMerkleTreeDepth(groupId);
    }
    
    /**
     * @dev Struct for poll pass data
     */
    struct PollPassData {
        address userAddress;
        string pollId;
        string passId;
        bool presencePassed;
        bool uniquenessPassed;
        uint256 issuedAt;
        uint256 expiresAt;
    }
}

