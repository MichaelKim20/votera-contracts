// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IProposalStorage.sol";

/// @notice 승인된 제안서의 실행에 필요한 기능을 정의합니다.
interface IExecutionManager {
    /// @notice 인출이 가능한지 확인해 준다
    /// @param proposalId 제안아이디
    function canBeWithdrawn(bytes32 proposalId) external view returns (bool);

    /// @notice 투표가 통과되어 실행이 가능한지 확인해 준다
    /// @param proposalId 제안아이디
    function canBeExecute(bytes32 proposalId) external view returns (bool);

    /// @notice 제안의 유형을 제공한다
    /// @param proposalId 제안아이디
    function getProposalType(bytes32 proposalId) external view returns (IProposalStorage.ProposalType);

    /// @notice 제안의 진행단계을 제공한다
    /// @param proposalId 제안아이디
    function getProposalPeriod(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);

    /// @notice 제안의 실행상태를 제공한다
    /// @param proposalId 제안아이디
    function getExecutionStates(bytes32 proposalId) external view returns (IProposalStorage.ExecutionStates);

    /// @notice 제안의 인출금액 제공한다
    /// @param proposalId 제안아이디
    function getWithdrawalAmount(bytes32 proposalId) external view returns (uint256);

    /// @notice 제안의 통과 후 예정된 실행을 진행한다
    /// @param proposalId 제안아이디
    function execute(bytes32 proposalId) external;
}
