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

/// @notice 투표에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract VoteStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IVoteStorage {
    // ================ Storage layout V1 ================

    bytes32[] private _keys;
    mapping(bytes32 => VoteData) private _votes;

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[48] private __gap;

    event PostBallot(bytes32 indexed proposalId, address indexed voter, Candidate indexed choice);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.VOTE_STORAGE_ID(), address(this));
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
        if (_votes[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    /// @notice 제안에 해당하는 투표정보를 생성한다
    /// @param proposalId 제안아이디
    function createVote(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_votes[proposalId].proposalId == bytes32(0x00), "1104");

        VoteData storage vote = _votes[proposalId];
        vote.proposalId = proposalId;

        _keys.push(proposalId);
    }

    /// @notice 투표정보의 갯수를 리턴한다
    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    /// @notice 투표에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getVoteSummary(bytes32 proposalId) external view override returns (uint256[3] memory) {
        require(_votes[proposalId].proposalId == proposalId, "1101");
        return _votes[proposalId].summary;
    }

    /// @notice 투표를 한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    /// @param choice 선택한 값
    function postBallot(bytes32 proposalId, address voter, Candidate choice) external override onlyVoteController {
        // 1. 유효성 검증 단계
        require(voter != address(0x0), "1105");
        require(_votes[proposalId].proposalId == proposalId, "1101");
        require(uint256(choice) <= 2, "1157");

        // 외부 컨트랙트 상태 검증
        require(getParticipantStorage().isVoter(proposalId, voter), "1153");
        IProposalStorage.ProposalData memory proposalData = getProposalStorage().getProposal(proposalId);
        require(proposalData.period == IProposalStorage.ProposalPeriod.VOTE, "1159");
        require(proposalData.voteResult == IProposalStorage.VoteResult.NONE, "1161");

        // 2. 상태 변경 단계
        BallotData storage ballot = _votes[proposalId].ballots[voter];
        uint256 oldChoice = uint256(ballot.choice);

        if (ballot.voter == voter) {
            _votes[proposalId].summary[oldChoice] -= 1;
        } else {
            ballot.voter = voter;
            _votes[proposalId].keys.push(voter);
        }

        ballot.timestamp = block.timestamp;
        ballot.choice = choice;
        _votes[proposalId].summary[uint256(choice)] += 1;

        // 3. 이벤트 발생 단계
        emit PostBallot(proposalId, voter, choice);
    }

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(bytes32 proposalId, address voter) external view override returns (BallotData memory) {
        require(_votes[proposalId].proposalId == proposalId, "1101");

        return _votes[proposalId].ballots[voter];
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
        require(last - first <= VoteraConst.MAX_PAGE_SIZE, "1106");

        BallotData[] memory res = new BallotData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            address voter = _votes[proposalId].keys[
                sortType == SortType.ASC ? idx : _votes[proposalId].keys.length - idx - 1
            ];
            res[idx - first] = _votes[proposalId].ballots[voter];
        }
        return res;
    }

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        require(_votes[proposalId].proposalId == proposalId, "1101");
        return _votes[proposalId].keys.length;
    }

    /// @notice 투표의 결과를 리턴한다
    /// @param proposalId 제안아이디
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

    function getBallotByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) internal view returns (BallotData memory) {
        require(idx < _votes[proposalId].keys.length, "1102");
        return
            _votes[proposalId].ballots[
                sortType == SortType.ASC
                    ? _votes[proposalId].keys[idx]
                    : _votes[proposalId].keys[_votes[proposalId].keys.length - idx - 1]
            ];
    }
}
