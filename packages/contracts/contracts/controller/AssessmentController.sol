// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IAssessmentController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract AssessmentController is Component, IAssessmentController {
    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID(), address(this));
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        return getAssessmentStorage().getSummary(proposalId);
    }

    function postBallot(bytes32 proposalId, uint256[5] calldata items) external override {
        getProposalStorage().transition(proposalId);
        getAssessmentStorage().postBallot(proposalId, msg.sender, items);
    }

    function getBallot(
        bytes32 proposalId,
        address voter
    ) external view override returns (IAssessmentStorage.BallotData memory) {
        return getAssessmentStorage().getBallot(proposalId, voter);
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (IAssessmentStorage.BallotData[] memory) {
        return getAssessmentStorage().getBallotList(proposalId, startIndex, endIndex, sortType);
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return getAssessmentStorage().getBallotLength(proposalId);
    }

    function postComment(bytes32 proposalId, string calldata message) external override {
        getProposalStorage().transition(proposalId);
        getAssessmentStorage().postComment(proposalId, msg.sender, message);
    }

    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (IAssessmentStorage.CommentData[] memory) {
        return getAssessmentStorage().getCommentList(proposalId, startIndex, endIndex, sortType);
    }

    function getCommentLength(bytes32 proposalId) external view override returns (uint256) {
        return getAssessmentStorage().getCommentLength(proposalId);
    }
}
