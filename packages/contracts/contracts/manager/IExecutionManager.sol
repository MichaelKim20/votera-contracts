// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IProposalStorage.sol";

interface IExecutionManager {
    function canBeWithdrawn(bytes32 proposalId) external view returns (bool);
    function canBeExecute(bytes32 proposalId) external view returns (bool);
    function getProposalType(bytes32 proposalId) external view returns (IProposalStorage.ProposalType);
    function getProposalPeriod(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);
    function getExecutionStates(bytes32 proposalId) external view returns (IProposalStorage.ExecutionStates);
    function getWithdrawalAmount(bytes32 proposalId) external view returns (uint256);
    function execute(bytes32 proposalId) external;
}
