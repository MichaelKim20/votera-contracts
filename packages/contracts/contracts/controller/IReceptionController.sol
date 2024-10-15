// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IProposalStorage.sol";
import "../component/IComponent.sol";

/// @notice 제안서에 대한 프론트엔드에서 필요한 최소한의 기능을 정의합니다
interface IReceptionController {
    /// @notice 제안을 위해 전달받는 데이터
    struct ProposalCreateData {
        // 제안의 종류
        IProposalStorage.ProposalType proposalType;
        // 제목
        string title;
        // 설명
        string description;
        // 제안아이디
        bytes32 proposalId;
        // 펀딩금액
        uint256 fundAmount;
        // 사전평가 기간 (1주일)
        uint256 assessmentPeriod;
        // 투표기간 (2주일)
        uint256 votePeriod;
        // 문서 아이디
        bytes32 documentId;
        // 시스템제안일 경우 세부유형
        IProposalStorage.SystemProposalType systemType;
        // 시스템 파라메터의 변경을 원하는 값
        IProposalStorage.SystemProposalParam[] params;
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 제안을 생성한다
    /// @param data 제안 생성 정보
    function createProposal(ProposalCreateData calldata data) external payable;

    /// @notice 제안아이디에 해당하는 제안정보를 제공한다
    /// @param proposalId 제안아이디
    function getProposal(bytes32 proposalId) external view returns (IProposalStorage.ProposalData memory);

    /// @notice 제안 인덱스에 해당하는 제안정보를 제공한다
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getProposalByIndex(
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (IProposalStorage.ProposalData memory);

    /// @notice 모든 제안정보들을 중 요청한 범위에 존재하는 제안정보들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IProposalStorage.ProposalData[] memory);

    /// @notice 모든 제안정보들의 갯수를 제공한다
    function getLength() external view returns (uint256);

    /// @notice 제안의 다음단계로의 진입을 체크한다
    /// @param proposalId 제안아이디
    function transition(bytes32 proposalId) external;

    /// @notice 제안의 상태를 제공한다
    /// @param proposalId 제안아이디
    function getStates(bytes32 proposalId) external view returns (IProposalStorage.ProposalStates);

    /// @notice 제안의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriod(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);

    /// @notice 제안이 기간이 전환된 후의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriodToTransition(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);
}
