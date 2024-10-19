// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";
import "../component/IComponent.sol";

/// @notice 투표에 대한 정보를 저장하는데 필요한 기능을 정의합니다.
interface IVoteStorage {
    enum Candidate {
        BLANK,
        YES,
        NO
    }

    struct BallotData {
        address voter;
        uint256 timestamp;
        Candidate choice;
    }

    struct VoteData {
        bytes32 proposalId;
        uint256[3] summary;
        address[] keys;
        mapping(address => BallotData) ballots;
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 제안에 해당하는 투표정보를 생성한다
    /// @param proposalId 제안아이디
    function createVote(bytes32 proposalId) external;

    /// @notice 투표정보의 갯수를 리턴한다
    function getLength() external view returns (uint256);

    /// @notice 투표에 대한 결과를 제공한다.
    /// @param proposalId 제안아이디
    function getVoteSummary(bytes32 proposalId) external view returns (uint256[3] memory);

    /// @notice 투표를 한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    /// @param choice 선택한 값
    function postBallot(bytes32 proposalId, address voter, Candidate choice) external;

    /// @notice 투표용지의 값을 제공한다
    /// @param proposalId 제안아이디
    /// @param voter 투표자
    function getBallot(bytes32 proposalId, address voter) external view returns (BallotData memory);

    /// @notice 전체 투표용지들 중 지정된 범위에 존재하는 투표용지들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (BallotData[] memory);

    /// @notice 전체 투표용지의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 투표의 결과를 리턴한다
    /// @param proposalId 제안아이디
    function getVoteResult(bytes32 proposalId) external view returns (IProposalStorage.VoteResult);
}
