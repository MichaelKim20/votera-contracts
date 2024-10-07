// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";

contract VoteController is Component, IVoteController {
    string public constant COMPONENT_ID = "VoteController";
    constructor(address addr) Component(addr) {
        addressStorage.setAddress(COMPONENT_ID, address(this));
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[3] memory) {
        return getVoteStorage().getSummary(proposalId);
    }

    function postBallot(bytes32 proposalId, IVoteStorage.Candidate choice) external override {
        getProposalStorage().transition(proposalId);
        getVoteStorage().postBallot(proposalId, msg.sender, choice);
    }

    function getBallot(
        bytes32 proposalId,
        address voter
    ) external view override returns (IVoteStorage.BallotData memory) {
        return getVoteStorage().getBallot(proposalId, voter);
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (IVoteStorage.BallotData[] memory) {
        return getVoteStorage().getBallotList(proposalId, startIndex, endIndex);
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return getVoteStorage().getBallotLength(proposalId);
    }

    function getVoterByIndex(bytes32 proposalId, uint256 idx) external view override returns (address) {
        return getParticipantStorage().getVoterByIndex(proposalId, idx);
    }

    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (address[] memory) {
        return getParticipantStorage().getVoterList(proposalId, startIndex, endIndex);
    }

    function getVoterLength(bytes32 proposalId) external view override returns (uint256) {
        return getParticipantStorage().getVoterLength(proposalId);
    }

    function isVoter(bytes32 proposalId, address item) external view override returns (bool) {
        return getParticipantStorage().isVoter(proposalId, item);
    }
}
