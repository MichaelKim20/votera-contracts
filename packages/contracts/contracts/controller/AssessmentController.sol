// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IAssessmentController.sol";
import "./Controller.sol";

import "../storage/IStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";

contract AssessmentController is Controller, IAssessmentController {
    constructor(ContractAddresses memory addresses) Controller(addresses) {
        IStorage(addresses.param).setAssessmentController(address(this));
        IStorage(addresses.assessment).setAssessmentController(address(this));
        IStorage(addresses.participant).setAssessmentController(address(this));
        IStorage(addresses.vote).setAssessmentController(address(this));
        IStorage(addresses.proposal).setAssessmentController(address(this));
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        return assessmentStorage.getSummary(proposalId);
    }

    function setBallot(bytes32 proposalId, uint256[5] calldata items) external override {
        assessmentStorage.setBallot(proposalId, msg.sender, items);
    }

    function getBallot(
        bytes32 proposalId,
        address voter
    ) external view override returns (IAssessmentStorage.BallotData memory) {
        return assessmentStorage.getBallot(proposalId, voter);
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (IAssessmentStorage.BallotData[] memory) {
        return assessmentStorage.getBallotList(proposalId, startIndex, endIndex);
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return assessmentStorage.getBallotLength(proposalId);
    }

    function addComment(bytes32 proposalId, string calldata message) external override {
        assessmentStorage.addComment(proposalId, msg.sender, message);
    }

    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (IAssessmentStorage.CommentData[] memory) {
        return assessmentStorage.getCommentList(proposalId, startIndex, endIndex);
    }

    function getCommentLength(bytes32 proposalId) external view override returns (uint256) {
        return assessmentStorage.getCommentLength(proposalId);
    }
}
