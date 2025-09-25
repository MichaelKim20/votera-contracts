// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteController.sol";

/// @notice 투표 대한 프론트엔드에서 필요한 최소한의 기능을 정의합니다
interface IVoteControllerV2 is IVoteController {
    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCostPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external;
}
