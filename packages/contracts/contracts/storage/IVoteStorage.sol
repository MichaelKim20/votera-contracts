// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";
import "../component/IComponent.sol";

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

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createVote(bytes32 proposalId) external;
    function getLength() external view returns (uint256);

    function getSummary(bytes32 proposalId) external view returns (uint256[3] memory);
    function postBallot(bytes32 proposalId, address voter, Candidate choice) external;
    function getBallot(bytes32 proposalId, address voter) external view returns (BallotData memory);
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (BallotData[] memory);
    function getBallotLength(bytes32 proposalId) external view returns (uint256);

    function getVoteResult(bytes32 proposalId) external view returns (IProposalStorage.VoteResult);
}
