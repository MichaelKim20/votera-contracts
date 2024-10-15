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

/// @notice 사전검사에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract AssessmentStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IAssessmentStorage {
    bytes32[] private _keys;
    mapping(bytes32 => AssessmentData) private _assessments;
    uint32 public constant MAX_ASSESS_COUNT = 5;

    event PostBallot(bytes32 proposalId, address voter, uint256[5] items);
    event PostComment(bytes32 proposalId, address writer, string message);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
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

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_assessments[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    /// @notice 사전평가 데이터를 생성한다
    /// @param proposalId 제안아이디
    function createAssessment(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_assessments[proposalId].proposalId == bytes32(0x00), "1104");

        AssessmentData storage assessment = _assessments[proposalId];
        assessment.proposalId = proposalId;

        _keys.push(proposalId);
    }

    /// @notice 등록된 제안의 갯수를 리턴한다
    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    /// @notice 사전검사에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].summary;
    }

    /// @notice 사전검사에 대한 투표를 한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자의 지갑지소
    /// @param items 항목별 제안에 대한 사전평가 점수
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

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(bytes32 proposalId, address voter) external view override returns (BallotData memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        BallotData memory ballot = _assessments[proposalId].ballots[voter];
        return ballot;
    }

    /// @notice 전체 투표용지들 중 지정된 범위에 존재하는 투표용지들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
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

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].keys.length;
    }

    /// @notice 사전검사에 대한 의견을 게시한다
    /// @param proposalId 제안아이디
    /// @param writer 게시자
    /// @param message 게시글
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

    /// @notice 전체 게시글들 중 지정된 범위에 존재하는 게시글들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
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

    /// @notice 전체 게시글의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getCommentLength(bytes32 proposalId) external view override returns (uint256) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].comments.length;
    }

    /// @notice 사전평가의 결과를 리턴한다
    /// @param proposalId 제안아이디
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
