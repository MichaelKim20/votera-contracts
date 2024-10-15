// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IAssessmentStorage.sol";
import "../component/IComponent.sol";

/// @notice 사전검사에 대한 프론트엔드에서 필요한 최소한의 기능을 정의합니다
interface IAssessmentController {
    /// @notice 사전검사에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getSummary(bytes32 proposalId) external view returns (uint256[5] memory);

    /// @notice 사전검사에 대한 투표를 한다
    /// @param proposalId 제안아이디
    /// @param items 항목별 제안에 대한 사전평가 점수
    function postBallot(bytes32 proposalId, uint256[5] calldata items) external;

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(bytes32 proposalId, address voter) external view returns (IAssessmentStorage.BallotData memory);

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
    ) external view returns (IAssessmentStorage.BallotData[] memory);

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 사전검사에 대한 의견을 게시한다
    function postComment(bytes32 proposalId, string calldata message) external;

    /// @notice 전체 게시글들 중 지정된 범위에 존재하는 게시글들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IAssessmentStorage.CommentData[] memory);

    /// @notice 전체 게시글의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getCommentLength(bytes32 proposalId) external view returns (uint256);
}
