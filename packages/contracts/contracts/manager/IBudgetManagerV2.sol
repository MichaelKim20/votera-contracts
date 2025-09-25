// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import { IBudgetManager } from "./IBudgetManager.sol";

/// @notice 커먼스버짓을 관리하고 있는 컨트랙트에서 필요한 최소한의 기능을 정의합니다.
interface IBudgetManagerV2 is IBudgetManager {
    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCostPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external;
}
