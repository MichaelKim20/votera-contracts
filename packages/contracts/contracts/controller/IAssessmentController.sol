// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IAssessmentStorage.sol";
import "../component/IComponent.sol";

interface IAssessmentController {
    function getSummary(bytes32 proposalId) external view returns (uint256[5] memory);

    function postBallot(bytes32 proposalId, uint256[5] calldata items) external;
    function getBallot(bytes32 proposalId, address voter) external view returns (IAssessmentStorage.BallotData memory);
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IAssessmentStorage.BallotData[] memory);
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    function postComment(bytes32 proposalId, string calldata message) external;
    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IAssessmentStorage.CommentData[] memory);
    function getCommentLength(bytes32 proposalId) external view returns (uint256);
}
