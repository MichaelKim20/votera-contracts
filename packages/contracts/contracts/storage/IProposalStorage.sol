// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IProposalStorage {
    enum ProposalStates {
        INVALID, // Not exist data
        CREATED, // Created
        REJECTED, // proposal rejected by assessment before vote
        ACCEPTED, // proposal accepted by assessment before vote
        FINISHED // Vote Finished
    }

    // The result of the proposal
    enum ProposalResult {
        NONE, // Not yet decided
        APPROVED, // Approved with sufficient positive votes
        REJECTED, // Rejected with insufficient positive votes
        INVALID_QUORUM, // Invalid due to the lack of the number sufficient for a quorum
        ASSESSMENT_FAILED // Not passed for the assessment
    }

    enum ProposalType {
        SYSTEM,
        FUND
    }

    struct ProposalCreateData {
        ProposalType proposalType;
        address proposer;
        string title;
        bytes32 proposalId;
        uint256 fundAmount;
        uint256 beginAssess;
        uint256 endAssess;
        uint256 beginVote;
        uint256 endVote;
    }

    struct ProposalData {
        ProposalType proposalType;
        address proposer;
        string title;
        bytes32 proposalId;
        uint256 fundAmount;
        uint256 beginAssess;
        uint256 endAssess;
        uint256 beginVote;
        uint256 endVote;
        ProposalStates states;
        ProposalResult proposalResult;
    }

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createProposal(ProposalCreateData calldata data) external;
    function getItemById(bytes32 proposalId) external view returns (ProposalData memory);
    function getItemByIndex(uint256 idx) external view returns (ProposalData memory);
    function getItemList(uint256 startIndex, uint256 endIndex) external view returns (ProposalData[] memory);
    function getLength() external view returns (uint256);
}
