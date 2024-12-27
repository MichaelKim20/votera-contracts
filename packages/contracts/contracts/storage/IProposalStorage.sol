// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../component/IComponent.sol";

/// @notice 제안서에 대한 정보를 저장하는데 필요한 기능을 정의합니다.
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
        IN_PROCESS,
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

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 제안을 생성한다
    /// @param data 제안 생성 정보
    function createProposal(ProposalCreateData calldata data) external;

    /// @notice 제안아이디에 해당하는 제안정보를 제공한다
    /// @param proposalId 제안아이디
    function getProposal(bytes32 proposalId) external view returns (ProposalData memory);

    /// @notice 제안 인덱스에 해당하는 제안정보를 제공한다
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getProposalByIndex(uint256 idx, IComponent.SortType sortType) external view returns (ProposalData memory);

    /// @notice 모든 제안정보들을 중 요청한 범위에 존재하는 제안정보들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (ProposalData[] memory);

    /// @notice 모든 제안정보들의 갯수를 제공한다
    function getLength() external view returns (uint256);

    /// @notice 제안의 다음단계로의 진입을 체크한다
    /// @param proposalId 제안아이디
    function transition(bytes32 proposalId) external;

    /// @notice 제안의 상태를 제공한다
    /// @param proposalId 제안아이디
    function getStates(bytes32 proposalId) external view returns (ProposalStates);

    /// @notice 제안의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriod(bytes32 proposalId) external view returns (ProposalPeriod);

    /// @notice 제안이 기간이 전환된 후의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriodToTransition(bytes32 proposalId) external view returns (ProposalPeriod);

    /// @notice 제안승인 후 예정된 실행이 이미 실행되었음을 기록한다
    /// @param proposalId 제안아이디
    function updateExecutionStates(bytes32 proposalId) external;

    /// @notice 유권자에게 제공하는 투표비용이 지불되었음을 기록한다
    /// @param proposalId 제안아이디
    function updateSendVoteCost(bytes32 proposalId) external;

    /// @notice 제안의 실행을 롤백한다
    /// @param proposalId 제안아이디
    function revertExecutionStates(bytes32 proposalId) external;
}
