// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract VoteController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IVoteController {
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.VOTE_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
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
        uint256 endIndex,
        SortType sortType
    ) external view override returns (IVoteStorage.BallotData[] memory) {
        return getVoteStorage().getBallotList(proposalId, startIndex, endIndex, sortType);
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return getVoteStorage().getBallotLength(proposalId);
    }

    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        SortType sortType
    ) external view override returns (address) {
        return getParticipantStorage().getVoterByIndex(proposalId, idx, sortType);
    }

    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (address[] memory) {
        return getParticipantStorage().getVoterList(proposalId, startIndex, endIndex, sortType);
    }

    function getVoterLength(bytes32 proposalId) external view override returns (uint256) {
        return getParticipantStorage().getVoterLength(proposalId);
    }

    function isVoter(bytes32 proposalId, address item) external view override returns (bool) {
        return getParticipantStorage().isVoter(proposalId, item);
    }
}
