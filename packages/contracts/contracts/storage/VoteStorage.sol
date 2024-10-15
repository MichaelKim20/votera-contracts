// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract VoteStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IVoteStorage {
    bytes32[] private _keys;
    mapping(bytes32 => VoteData) private _votes;

    event PostBallot(bytes32 proposalId, address voter, Candidate choice);

    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.VOTE_STORAGE_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_votes[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    function createVote(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_votes[proposalId].proposalId == bytes32(0x00), "1104");

        VoteData storage vote = _votes[proposalId];
        vote.proposalId = proposalId;

        _keys.push(proposalId);
    }

    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[3] memory) {
        require(_votes[proposalId].proposalId == proposalId, "1101");
        return _votes[proposalId].summary;
    }

    function postBallot(bytes32 proposalId, address voter, Candidate choice) external override onlyVoteController {
        require(voter != address(0x0), "1105");
        require(_votes[proposalId].proposalId == proposalId, "1101");
        require(getParticipantStorage().isVoter(proposalId, voter), "1112");
        require(uint256(choice) <= 2, "1116");

        IProposalStorage.ProposalData memory proposalData = getProposalStorage().getProposal(proposalId);
        if (proposalData.period == IProposalStorage.ProposalPeriod.VOTE) {
            BallotData storage ballot = _votes[proposalId].ballots[voter];
            if (ballot.voter == voter) {
                _votes[proposalId].summary[uint256(_votes[proposalId].ballots[voter].choice)] -= 1;
            } else {
                ballot.voter = voter;
                _votes[proposalId].keys.push(voter);
            }
            ballot.timestamp = block.timestamp;
            ballot.choice = choice;
            _votes[proposalId].summary[uint256(choice)] += 1;
            emit PostBallot(proposalId, voter, choice);
        }
    }

    function getBallot(bytes32 proposalId, address voter) external view override returns (BallotData memory) {
        require(_votes[proposalId].proposalId == proposalId, "1101");

        return _votes[proposalId].ballots[voter];
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (BallotData[] memory) {
        require(_votes[proposalId].proposalId == proposalId, "1101");
        uint256 length = _votes[proposalId].keys.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        BallotData[] memory res = new BallotData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            address voter = _votes[proposalId].keys[
                sortType == SortType.ASC ? idx : _votes[proposalId].keys.length - idx - 1
            ];
            res[idx - first] = _votes[proposalId].ballots[voter];
        }
        return res;
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        require(_votes[proposalId].proposalId == proposalId, "1101");
        return _votes[proposalId].keys.length;
    }

    function getVoteResult(bytes32 proposalId) external view override returns (IProposalStorage.VoteResult) {
        require(_votes[proposalId].proposalId == proposalId, "1101");

        uint256 ballotCount = _votes[proposalId].keys.length;
        if (ballotCount == 0) return IProposalStorage.VoteResult.INVALID_QUORUM;

        uint256 voterCount = getParticipantStorage().getVoterLength(proposalId);

        IParamStorage.ParamValue memory quorumFactor = getParamStorage().getVoteQuorumFactor();
        IParamStorage.ParamValue memory approvalDP = getParamStorage().getApprovalDiffPercent();

        uint256[3] memory summary = _votes[proposalId].summary;

        if (ballotCount * quorumFactor.multiple >= quorumFactor.value * voterCount) {
            if (
                (summary[1] <= summary[2]) ||
                ((summary[1] - summary[2]) * approvalDP.multiple) / voterCount < approvalDP.value
            ) {
                return IProposalStorage.VoteResult.REJECTED;
            } else {
                return IProposalStorage.VoteResult.APPROVED;
            }
        } else {
            return IProposalStorage.VoteResult.INVALID_QUORUM;
        }
    }
}
