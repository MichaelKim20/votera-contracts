// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../component/IComponent.sol";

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
        EXECUTION,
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

    enum ExecutionStates {
        NONE,
        FINISHED
    }

    enum ProposalType {
        SYSTEM,
        FUND
    }

    enum SystemProposalType {
        NORMAL,
        PARAMETER
    }

    struct SystemProposalParam {
        string name;
        uint256 value;
        uint256 multiple;
    }

    struct ProposalCreateData {
        ProposalType proposalType;
        string title;
        string description;
        address proposer;
        bytes32 proposalId;
        uint256 fundAmount;
        uint256 assessmentPeriod;
        uint256 votePeriod;
        bytes32 documentId;
        SystemProposalType systemType;
        SystemProposalParam[] params;
    }

    struct ProposalData {
        ProposalType proposalType;
        string title;
        string description;
        address proposer;
        bytes32 proposalId;
        uint256 fundAmount;
        bytes32 documentId;
        uint256 beginAssess;
        uint256 endAssess;
        uint256 beginVote;
        uint256 endVote;
        SystemProposalType systemType;
        SystemProposalParam[] params;
        ProposalStates states;
        ProposalPeriod period;
        AssessmentResult assessmentResult;
        VoteResult voteResult;
        ExecutionStates executionStates;
        bool sendVoteCost;
    }
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createProposal(ProposalCreateData calldata data) external;
    function getProposal(bytes32 proposalId) external view returns (ProposalData memory);
    function getProposalByIndex(uint256 idx, IComponent.SortType sortType) external view returns (ProposalData memory);
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (ProposalData[] memory);
    function getLength() external view returns (uint256);

    function transition(bytes32 proposalId) external;
    function getStates(bytes32 proposalId) external view returns (ProposalStates);
    function getPeriod(bytes32 proposalId) external view returns (ProposalPeriod);
    function getPeriodToTransition(bytes32 proposalId) external view returns (ProposalPeriod);

    function updateExecutionStates(bytes32 proposalId) external;
    function updateSendVoteCost(bytes32 proposalId) external;
}
