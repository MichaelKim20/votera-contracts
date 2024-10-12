// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";
import "../component/IComponent.sol";

interface IAssessmentStorage {
    struct BallotData {
        address voter;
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
        mapping(address => BallotData) ballots;
        CommentData[] comments;
    }

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createAssessment(bytes32 proposalId) external;
    function getLength() external view returns (uint256);

    function getSummary(bytes32 proposalId) external view returns (uint256[5] memory);

    function postBallot(bytes32 proposalId, address voter, uint256[5] calldata items) external;
    function getBallot(bytes32 proposalId, address voter) external view returns (BallotData memory);
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (BallotData[] memory);
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    function postComment(bytes32 proposalId, address writer, string calldata message) external;
    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (CommentData[] memory);
    function getCommentLength(bytes32 proposalId) external view returns (uint256);

    function getAssessmentResult(bytes32 proposalId) external view returns (IProposalStorage.AssessmentResult);
}
