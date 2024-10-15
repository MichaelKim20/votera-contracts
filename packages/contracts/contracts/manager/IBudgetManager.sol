// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

/// @notice 커먼스버짓을 관리하고 있는 컨트랙트에서 필요한 최소한의 기능을 정의합니다.
interface IBudgetManager {
    /// @notice 승인된 제안의 요청한 펀딩자금을 인출한다.
    /// 제안자가 ExecutionManager 에서 호출하면 ExecutionManager 가 이함수를 호출한다.
    /// @param proposalId 제안아이디
    /// @param proposer 제안자
    function withdraw(bytes32 proposalId, address proposer) external;
    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCost(bytes32 proposalId) external;
}
