// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IVoteStorage.sol";

interface IVoteController {
    function getSummary(bytes32 proposalId) external view returns (uint256[3] memory);
    function postBallot(bytes32 proposalId, IVoteStorage.Candidate choice) external;
    function getBallot(bytes32 proposalId, address voter) external view returns (IVoteStorage.BallotData memory);
    function getBallotList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external view returns (IVoteStorage.BallotData[] memory);
    function getBallotLength(bytes32 proposalId) external view returns (uint256);
}
