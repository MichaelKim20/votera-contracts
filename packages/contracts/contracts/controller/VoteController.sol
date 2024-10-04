// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteController.sol";
import "./Controller.sol";

import "../storage/IStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";

contract VoteController is Controller, IVoteController {
    constructor(ContractAddresses memory addresses) Controller(addresses) {
        IStorage(addresses.param).setVoteController(address(this));
        IStorage(addresses.assessment).setVoteController(address(this));
        IStorage(addresses.participant).setVoteController(address(this));
        IStorage(addresses.vote).setVoteController(address(this));
        IStorage(addresses.proposal).setVoteController(address(this));
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[3] memory) {
        return voteStorage.getSummary(proposalId);
    }

    function setBallot(bytes32 proposalId, IVoteStorage.Candidate choice) external override {
        voteStorage.setBallot(proposalId, msg.sender, choice);
    }

    function getBallot(
        bytes32 proposalId,
        address voter
    ) external view override returns (IVoteStorage.BallotData memory) {
        return voteStorage.getBallot(proposalId, voter);
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (IVoteStorage.BallotData[] memory) {
        return voteStorage.getBallotList(proposalId, startIndex, endIndex);
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return voteStorage.getBallotLength(proposalId);
    }
}
