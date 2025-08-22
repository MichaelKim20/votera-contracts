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
    uint256 public constant MAX_ASSESS_COUNT = 5;

    // ================ Storage layout V1 ================
    /// @dev 평가 ID 목록
    bytes32[] private _keys;

    /// @dev 평가 데이터 매핑
    mapping(bytes32 => AssessmentData) private _assessments;

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[48] private __gap;

    event PostScore(bytes32 indexed proposalId, address indexed evaluator, uint256[5] items, uint256 timestamp);
    event PostComment(bytes32 indexed proposalId, address indexed writer, string message, uint256 timestamp);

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
        require(_msgSender() == owner(), "1209");
        require(newImplementation != address(0), "1210");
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
    function getAssessmentSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        return _assessments[proposalId].summary;
    }

    /// @notice 사전검사에 대한 참여한다
    /// @param proposalId 제안아이디
    /// @param evaluator 평가자의 지갑주소
    /// @param items 항목별 제안에 대한 사전평가 점수
    function postScore(
        bytes32 proposalId,
        address evaluator,
        uint256[5] calldata items
    ) external override onlyAssessmentController {
        // 1. 기본 입력값 검증
        require(evaluator != address(0x0), "1105");
        require(_assessments[proposalId].proposalId == proposalId, "1101");

        // 2. 제안 상태 및 기간 검증
        IProposalStorage.ProposalData memory proposalData = getProposalStorage().getProposal(proposalId);
        require(proposalData.period == IProposalStorage.ProposalPeriod.ASSESSMENT, "1158");
        require(proposalData.assessmentResult == IProposalStorage.AssessmentResult.NONE, "1160");

        // 3. 투표자 자격 검증
        require(getEvaluatorStorage().isEvaluator(proposalId, evaluator), "1153");

        // 4. 점수 범위 검증
        for (uint256 idx = 0; idx < items.length; idx++) {
            require(items[idx] <= 10, "1156");
        }

        // 상태 변경 로직
        ScoreData storage ballot = _assessments[proposalId].ballots[evaluator];
        bool isNewVoter = ballot.evaluator != evaluator;

        if (!isNewVoter) {
            for (uint256 idx = 0; idx < ballot.items.length; idx++) {
                _assessments[proposalId].summary[idx] -= ballot.items[idx];
            }
        } else {
            ballot.evaluator = evaluator;
            _assessments[proposalId].keys.push(evaluator);
        }

        ballot.timestamp = block.timestamp;
        for (uint256 idx = 0; idx < items.length; idx++) {
            ballot.items[idx] = items[idx];
            _assessments[proposalId].summary[idx] += items[idx];
        }

        emit PostScore(proposalId, evaluator, items, block.timestamp);
    }

    /// @notice 사전평가의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param evaluator 평가자의 지갑주소
    function getScore(bytes32 proposalId, address evaluator) external view override returns (ScoreData memory) {
        require(_assessments[proposalId].proposalId == proposalId, "1101");
        ScoreData memory ballot = _assessments[proposalId].ballots[evaluator];
        return ballot;
    }

    /// @notice 전체 사전평가들 중 지정된 범위에 존재하는 사전평가들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getScoreList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (ScoreData[] memory) {
        require(endIndex >= startIndex && endIndex - startIndex <= VoteraConst.MAX_PAGE_SIZE, "1203");
        require(_assessments[proposalId].proposalId == proposalId, "1101");

        // storage 값을 한 번만 읽도록 수정
        AssessmentData storage assessment = _assessments[proposalId];
        uint256 keysLength = assessment.keys.length;
        uint256 first = (startIndex <= keysLength - 1) ? startIndex : keysLength;
        uint256 last = (endIndex <= keysLength) ? endIndex : keysLength;

        ScoreData[] memory res = new ScoreData[](last - first);
        mapping(address => ScoreData) storage ballots = assessment.ballots;

        for (uint256 idx = first; idx < last; idx++) {
            uint256 actualIndex = sortType == SortType.ASC ? idx : keysLength - idx - 1;
            address voter = assessment.keys[actualIndex];
            res[idx - first] = ballots[voter];
        }
        return res;
    }

    /// @notice 전체 사전평가들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getScoreLength(bytes32 proposalId) external view override returns (uint256) {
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
        require(
            getParticipantStorage().isVoter(proposalId, writer) ||
                getEvaluatorStorage().isEvaluator(proposalId, writer),
            "1154"
        );
        require(bytes(message).length > 0 && bytes(message).length <= VoteraConst.MAX_COMMENT_LENGTH, "1211");

        CommentData storage comment = _assessments[proposalId].comments.push();
        comment.writer = writer;
        comment.message = message;
        comment.timestamp = block.timestamp;

        emit PostComment(proposalId, writer, message, block.timestamp);
    }

    /// @notice 전체 게시글 중 지정된 범위에 존재하는 게시글들을 제공한다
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
        require(endIndex >= startIndex && endIndex - startIndex <= VoteraConst.MAX_PAGE_SIZE, "1203");
        require(_assessments[proposalId].proposalId == proposalId, "1101");

        // storage 값을 한 번만 읽도록 수정
        uint256 commentsLength = _assessments[proposalId].comments.length;
        uint256 first = (startIndex <= commentsLength - 1) ? startIndex : commentsLength;
        uint256 last = (endIndex <= commentsLength) ? endIndex : commentsLength;

        CommentData[] memory res = new CommentData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            uint256 actualIndex = sortType == SortType.ASC ? idx : commentsLength - idx - 1;
            res[idx - first] = _assessments[proposalId].comments[actualIndex];
        }
        return res;
    }

    /// @notice 전체 게시글 갯수를 제공한다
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
        IParamStorage.ParamValue memory individualParamValue = getParamStorage().getAssessmentIndividual();
        IParamStorage.ParamValue memory averageParamValue = getParamStorage().getAssessmentAverage();

        require(_assessments[proposalId].proposalId == proposalId, "1101");
        uint256[MAX_ASSESS_COUNT] memory summary = _assessments[proposalId].summary;
        uint256 length = _assessments[proposalId].keys.length;

        if (length == 0) return IProposalStorage.AssessmentResult.REJECTED;

        uint256 total = 0;
        bool passed = true;
        for (uint256 idx = 0; idx < MAX_ASSESS_COUNT; idx++) {
            total += summary[idx];
            if (summary[idx] < (individualParamValue.value * length) / individualParamValue.multiple) {
                passed = false;
                break;
            }
        }

        if ((passed) && (total < (averageParamValue.value * length * MAX_ASSESS_COUNT) / averageParamValue.multiple)) {
            passed = false;
        }

        return passed ? IProposalStorage.AssessmentResult.APPROVED : IProposalStorage.AssessmentResult.REJECTED;
    }

    function getScoreByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) internal view returns (ScoreData memory) {
        require(idx < _assessments[proposalId].keys.length, "1102");
        return
            _assessments[proposalId].ballots[
                sortType == SortType.ASC
                    ? _assessments[proposalId].keys[idx]
                    : _assessments[proposalId].keys[_assessments[proposalId].keys.length - idx - 1]
            ];
    }
}
