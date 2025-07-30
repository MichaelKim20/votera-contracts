// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";
import "../component/IComponent.sol";

/// @notice 사전검사에 대한 정보를 저장하는데 필요한 기능을 정의합니다.
interface IAssessmentStorage {
    struct ScoreData {
        address evaluator;
        uint256 timestamp;
        uint256[5] items;
    }

    struct CommentData {
        string message;
        address writer;
        uint256 timestamp;
    }

    struct AssessmentData {
        bytes32 proposalId;
        uint256[5] summary;
        address[] keys;
        mapping(address => ScoreData) ballots;
        CommentData[] comments;
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 사전평가 데이터를 생성한다
    /// @param proposalId 제안아이디
    function createAssessment(bytes32 proposalId) external;

    /// @notice 등록된 제안의 갯수를 리턴한다
    function getLength() external view returns (uint256);

    /// @notice 사전검사에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getAssessmentSummary(bytes32 proposalId) external view returns (uint256[5] memory);

    /// @notice 사전검사에 대한 참여한다
    /// @param proposalId 제안아이디
    /// @param evaluator 평가자의 지갑주소
    /// @param items 항목별 제안에 대한 사전평가 점수
    function postScore(bytes32 proposalId, address evaluator, uint256[5] calldata items) external;

    /// @notice 사전평가의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param evaluator 평가자의 지갑주소
    function getScore(bytes32 proposalId, address evaluator) external view returns (ScoreData memory);

    /// @notice 전체 사전평가들 중 지정된 범위에 존재하는 사전평가들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getScoreList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (ScoreData[] memory);

    /// @notice 전체 사전평가들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getScoreLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 사전검사에 대한 의견을 게시한다
    /// @param proposalId 제안아이디
    /// @param writer 게시자
    /// @param message 게시글
    function postComment(bytes32 proposalId, address writer, string calldata message) external;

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
    ) external view returns (CommentData[] memory);

    /// @notice 전체 게시글의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getCommentLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 사전평가의 결과를 리턴한다
    /// @param proposalId 제안아이디
    function getAssessmentResult(bytes32 proposalId) external view returns (IProposalStorage.AssessmentResult);
}
