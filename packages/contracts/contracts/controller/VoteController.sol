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

/// @notice 투표에 대한 프론트엔드에서 필요한 기능을 제공한다.
contract VoteController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IVoteController {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.VOTE_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    /// @notice 투표에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getVoteSummary(bytes32 proposalId) external view override returns (uint256[3] memory) {
        return getVoteStorage().getVoteSummary(proposalId);
    }

    /// @notice 투표를 한다
    /// @param proposalId 제안아이디
    /// @param choice 선택한 값
    function postBallot(bytes32 proposalId, IVoteStorage.Candidate choice) external override whenNotPaused {
        getProposalStorage().transition(proposalId);
        getVoteStorage().postBallot(proposalId, msg.sender, choice);
    }

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(
        bytes32 proposalId,
        address voter
    ) external view override returns (IVoteStorage.BallotData memory) {
        return getVoteStorage().getBallot(proposalId, voter);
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
    ) external view override returns (IVoteStorage.BallotData[] memory) {
        return getVoteStorage().getBallotList(proposalId, startIndex, endIndex, sortType);
    }

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view override returns (uint256) {
        return getVoteStorage().getBallotLength(proposalId);
    }

    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param proposalId 제안아이디
    /// @param idx 배열의 순번
    /// @param sortType 정렬순서
    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        SortType sortType
    ) external view override returns (address) {
        return getParticipantStorage().getVoterByIndex(proposalId, idx, sortType);
    }

    /// @notice 전체 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (address[] memory) {
        return getParticipantStorage().getVoterList(proposalId, startIndex, endIndex, sortType);
    }

    /// @notice 전체 유권자들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getVoterLength(bytes32 proposalId) external view override returns (uint256) {
        return getParticipantStorage().getVoterLength(proposalId);
    }

    /// @notice 유권자인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 유권자이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isVoter(bytes32 proposalId, address item) external view override returns (bool) {
        return getParticipantStorage().isVoter(proposalId, item);
    }

    /// @notice 인덱스에 해당하는 사전평가 구성원의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view override returns (address) {
        return getEvaluatorStorage().getEvaluatorByIndex(proposalId, idx, sortType);
    }

    /// @notice 전체 사전평가 구성원들 중 지정된 범위에 존재하는 사전평가 구성원들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        return getEvaluatorStorage().getEvaluatorList(proposalId, startIndex, endIndex, sortType);
    }

    /// @notice 전체 사전평가 구성원들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getEvaluatorLength(bytes32 proposalId) external view override returns (uint256) {
        return getEvaluatorStorage().getEvaluatorLength(proposalId);
    }

    /// @notice 사전평가 구성원인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 사전평가 구성원이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isEvaluator(bytes32 proposalId, address item) external view override returns (bool) {
        return getEvaluatorStorage().isEvaluator(proposalId, item);
    }

    function sendVoteCost(bytes32 proposalId) external override {
        getBudgetManager().sendVoteCost(proposalId);
    }
}
