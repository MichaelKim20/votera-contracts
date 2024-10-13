// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IAssessmentController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract AssessmentController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IAssessmentController {
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        return getAssessmentStorage().getSummary(proposalId);
    }

    function postBallot(bytes32 proposalId, uint256[5] calldata items) external override {
        getProposalStorage().transition(proposalId);
        getAssessmentStorage().postBallot(proposalId, _msgSender(), items);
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
        getAssessmentStorage().postComment(proposalId, _msgSender(), message);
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
