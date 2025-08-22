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

/// @notice 사전검사에 대한 프론트엔드에서 필요한 기능을 제공한다.
contract AssessmentController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IAssessmentController {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1209");
        require(newImplementation != address(0), "1210");
    }

    /// @notice 사전검사에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getAssessmentSummary(bytes32 proposalId) external view override returns (uint256[5] memory) {
        return getAssessmentStorage().getAssessmentSummary(proposalId);
    }

    /// @notice 사전검사에 대한 참여 한다
    /// @param proposalId 제안아이디
    /// @param items 항목별 제안에 대한 사전평가 점수
    function postScore(bytes32 proposalId, uint256[5] calldata items) external override whenNotPaused {
        getProposalStorage().transition(proposalId);
        getAssessmentStorage().postScore(proposalId, _msgSender(), items);
    }

    /// @notice 사전평가의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getScore(
        bytes32 proposalId,
        address voter
    ) external view override returns (IAssessmentStorage.ScoreData memory) {
        return getAssessmentStorage().getScore(proposalId, voter);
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
    ) external view override returns (IAssessmentStorage.ScoreData[] memory) {
        return getAssessmentStorage().getScoreList(proposalId, startIndex, endIndex, sortType);
    }

    /// @notice 전체 사전평가의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getScoreLength(bytes32 proposalId) external view override returns (uint256) {
        return getAssessmentStorage().getScoreLength(proposalId);
    }

    /// @notice 사전검사에 대한 의견을 게시한다
    /// @param proposalId 제안아이디
    /// @param message 게시글
    function postComment(bytes32 proposalId, string calldata message) external override whenNotPaused {
        getProposalStorage().transition(proposalId);
        getAssessmentStorage().postComment(proposalId, _msgSender(), message);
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
    ) external view override returns (IAssessmentStorage.CommentData[] memory) {
        return getAssessmentStorage().getCommentList(proposalId, startIndex, endIndex, sortType);
    }

    /// @notice 전체 게시글의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getCommentLength(bytes32 proposalId) external view override returns (uint256) {
        return getAssessmentStorage().getCommentLength(proposalId);
    }
}
