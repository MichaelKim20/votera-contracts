// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IAssessmentStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract AssessmentStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IAssessmentStorage {
    bytes32[] private _keys;
    mapping(bytes32 => AssessmentData) private _assessments;
    uint32 public constant MAX_ASSESS_COUNT = 5;

    event PostBallot(bytes32 proposalId, address voter, uint256[5] items);
    event PostComment(bytes32 proposalId, address writer, string message);

    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.ASSESSMENT_STORAGE_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_assessments[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    function createAssessment(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_assessments[proposalId].proposalId == bytes32(0x00), "1104");

        AssessmentData storage assessment = _assessments[proposalId];
        assessment.proposalId = proposalId;

        _keys.push(proposalId);
    }

    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    function getSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].summary;
    }

    function postBallot(
        bytes32 proposalId,
        address voter,
        uint256[5] calldata items
    ) external override onlyAssessmentController {
        require(voter != address(0x0), "1105");
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        require(getParticipantStorage().isVoter(proposalId, voter), "1112");
        for (uint256 idx = 0; idx < items.length; idx++) {
            require(items[idx] <= 10, "1115");
        }

        IProposalStorage.ProposalData memory proposalData = getProposalStorage().getProposal(proposalId);
        if (proposalData.period == IProposalStorage.ProposalPeriod.ASSESSMENT) {
            BallotData storage ballot = _assessments[proposalId].ballots[voter];
            if (ballot.voter == voter) {
                for (uint256 idx = 0; idx < _assessments[proposalId].ballots[voter].items.length; idx++) {
                    _assessments[proposalId].summary[idx] -= _assessments[proposalId].ballots[voter].items[idx];
                }
            } else {
                ballot.voter = voter;
                _assessments[proposalId].keys.push(voter);
            }
            ballot.timestamp = block.timestamp;
            for (uint256 idx = 0; idx < items.length; idx++) {
                ballot.items[idx] = items[idx];
                _assessments[proposalId].summary[idx] += items[idx];
            }

            emit PostBallot(proposalId, voter, items);
        }
    }

    function getBallot(bytes32 proposalId, address voter) external view override returns (BallotData memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        BallotData memory ballot = _assessments[proposalId].ballots[voter];
        return ballot;
    }

    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (BallotData[] memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        uint256 length = _assessments[proposalId].keys.length;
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
            address voter = _assessments[proposalId].keys[
                sortType == SortType.ASC ? idx : _assessments[proposalId].keys.length - idx - 1
            ];
            res[idx - first] = _assessments[proposalId].ballots[voter];
        }
        return res;
    }

    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].keys.length;
    }

    function postComment(
        bytes32 proposalId,
        address writer,
        string calldata message
    ) external override onlyAssessmentController {
        require(writer != address(0x0), "1105");
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        require(getParticipantStorage().isVoter(proposalId, writer), "1113");

        IProposalStorage.ProposalData memory proposalData = getProposalStorage().getProposal(proposalId);
        if (proposalData.period == IProposalStorage.ProposalPeriod.ASSESSMENT) {
            _assessments[proposalId].comments.push(CommentData(message, writer, block.timestamp));
            emit PostComment(proposalId, writer, message);
        }
    }

    function getCommentList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (CommentData[] memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        uint256 length = _assessments[proposalId].comments.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        CommentData[] memory res = new CommentData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            res[idx - first] = _assessments[proposalId].comments[
                sortType == SortType.ASC ? idx : _assessments[proposalId].comments.length - idx - 1
            ];
        }
        return res;
    }

    function getCommentLength(bytes32 proposalId) external view override returns (uint256) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].comments.length;
    }

    function getAssessmentResult(
        bytes32 proposalId
    ) external view override returns (IProposalStorage.AssessmentResult) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        uint256[MAX_ASSESS_COUNT] memory summary = _assessments[proposalId].summary;
        uint256 length = _assessments[proposalId].keys.length;

        if (length == 0) return IProposalStorage.AssessmentResult.REJECTED;

        IParamStorage.ParamValue memory individualParamValue = getParamStorage().getAssessmentIndividual();

        uint256 total = 0;
        bool passed = true;
        for (uint256 idx = 0; idx < MAX_ASSESS_COUNT; idx++) {
            total += summary[idx];
            if (summary[idx] < (individualParamValue.value * length) / individualParamValue.multiple) {
                passed = false;
                break;
            }
        }

        IParamStorage.ParamValue memory averageParamValue = getParamStorage().getAssessmentAverage();
        if ((passed) && (total < (averageParamValue.value * length * MAX_ASSESS_COUNT) / averageParamValue.multiple)) {
            passed = false;
        }

        if (passed) {
            return IProposalStorage.AssessmentResult.APPROVED;
        } else {
            return IProposalStorage.AssessmentResult.REJECTED;
        }
    }
}
