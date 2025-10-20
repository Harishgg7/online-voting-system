// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// This contract manages the immutable record of candidates and votes.
contract VotingContract {
    // State Variables
    address public immutable owner; // The address that deployed the contract (Admin/Election Officer)

    // Struct to hold candidate data
    struct Candidate {
        string name;
        uint256 voteCount;
    }

    // Mapping to store candidate data, indexed by a sequential ID starting from 1
    mapping(uint256 => Candidate) public candidates;
    uint256 public candidatesCount; // Tracks the total number of candidates registered

    // Mapping to prevent double voting. Key is a unique voter identifier (hash of Aadhaar/voter_id).
    mapping(bytes32 => bool) public hasVoted;

    // Events to log important actions on the blockchain
    event CandidateRegistered(uint256 indexed candidateId, string name);
    event VoteCast(bytes32 indexed voterId, uint256 indexed candidateId);

    // Constructor: Sets the contract creator as the owner
    constructor() {
        owner = msg.sender;
    }

    // Modifier to restrict access to the owner
    modifier onlyOwner() {
        require(msg.sender == owner, "Only the election authority can perform this action.");
        _;
    }

    // Function to register a new candidate. Only callable by the owner.
    function addCandidate(string memory _name) public onlyOwner {
        candidatesCount++;
        candidates[candidatesCount] = Candidate(_name, 0);
        emit CandidateRegistered(candidatesCount, _name);
    }

    // Function for a registered voter to cast their vote.
    // The '_voterId' will be a secure hash of the user's government ID (e.g., Aadhaar hash) passed from the backend.
    function castVote(bytes32 _voterId, uint256 _candidateId) public {
        // 1. Check for double voting
        require(!hasVoted[_voterId], "Error: Voter has already cast a ballot.");
        
        // 2. Validate candidate ID
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Error: Invalid candidate ID.");

        // 3. Mark the voter as having voted
        hasVoted[_voterId] = true;

        // 4. Record the vote
        candidates[_candidateId].voteCount++;

        // 5. Emit event for logging
        emit VoteCast(_voterId, _candidateId);
    }
}
