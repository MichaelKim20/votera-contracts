// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IVoteStorage.sol";
import "../component/IComponent.sol";
import { IParticipantStorage } from "../storage/IParticipantStorage.sol";

/// @notice 투표 대한 프론트엔드에서 필요한 최소한의 기능을 정의합니다
interface IVoteController {
    /// @notice 투표에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getVoteSummary(bytes32 proposalId) external view returns (uint256[3] memory);

    /// @notice 투표를 한다
    /// @param proposalId 제안아이디
    /// @param choice 선택한 값
    function postBallot(bytes32 proposalId, IVoteStorage.Candidate choice) external;

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(bytes32 proposalId, address voter) external view returns (IVoteStorage.BallotData memory);

    /// @notice 전체 투표용지들 중 지정된 범위에 존재하는 투표용지들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IVoteStorage.BallotData[] memory);

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param proposalId 제안아이디
    /// @param idx 배열의 순번
    /// @param sortType 정렬순서
    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (address);

    /// @notice 전체 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    /// @notice 전체 유권자들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getVoterLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 유권자인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 유권자이면 true를 리턴하고 그렇지 않으면 false를 리턴한다
    function isVoter(bytes32 proposalId, address item) external view returns (bool);

    /// @notice 인덱스에 해당하는 사전평가 구성원의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (address);

    /// @notice 전체 사전평가 구성원들 중 지정된 범위에 존재하는 사전평가 구성원들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    /// @notice 전체 사전평가 구성원들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getEvaluatorLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 사전평가 구성원인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 사전평가 구성원이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isEvaluator(bytes32 proposalId, address item) external view returns (bool);

    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCost(bytes32 proposalId) external;
}
