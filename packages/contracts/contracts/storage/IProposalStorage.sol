// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IProposalStorage {
    enum ProposalStates {
        NONE,
        OPENED,
        CLOSED
    }

    enum ProposalPeriod {
        NONE,
        ASSESSMENT,
        VOTE,
        WITHDRAWAL,
        FINISHED
    }

    enum AssessmentResult {
        NONE,
        APPROVED,
        REJECTED
    }

    enum VoteResult {
        NONE,
        APPROVED,
        REJECTED,
        INVALID_QUORUM
    }

    enum WithdrawalStates {
        NONE,
        FINISHED
    }

    enum ProposalType {
        SYSTEM,
        FUND
    }

    struct ProposalCreateData {
        ProposalType proposalType;
        string title;
        address proposer;
        bytes32 proposalId;
        uint256 fundAmount;
        uint256 assessmentPeriod;
        uint256 votePeriod;
        bytes32 documentId;
    }

    struct ProposalData {
        ProposalType proposalType;
        string title;
        address proposer;
        bytes32 proposalId;
        uint256 fundAmount;
        bytes32 documentId;
        uint256 beginAssess;
        uint256 endAssess;
        uint256 beginVote;
        uint256 endVote;
        ProposalStates states;
        ProposalPeriod period;
        AssessmentResult assessmentResult;
        VoteResult voteResult;
        WithdrawalStates withdrawalStates;
        bool sendVoteCost;
    }

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createProposal(ProposalCreateData calldata data) external;
    function getProposal(bytes32 proposalId) external view returns (ProposalData memory);
    function getProposalByIndex(uint256 idx) external view returns (ProposalData memory);
    function getProposalList(uint256 startIndex, uint256 endIndex) external view returns (ProposalData[] memory);
    function getLength() external view returns (uint256);

    function transition(bytes32 proposalId) external;
    function getStates(bytes32 proposalId) external view returns (ProposalStates);
    function getPeriod(bytes32 proposalId) external view returns (ProposalPeriod);
    function getPeriodToTransition(bytes32 proposalId) external view returns (ProposalPeriod);

    function updateWithdrawalStates(bytes32 proposalId) external;
    function updateSendVoteCost(bytes32 proposalId) external;
}
