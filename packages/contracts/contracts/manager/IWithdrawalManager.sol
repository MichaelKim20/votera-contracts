// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IProposalStorage.sol";

interface IWithdrawalManager {
    function canBeWithdrawn(bytes32 proposalId) external view returns (bool);
    function getProposalType(bytes32 proposalId) external view returns (IProposalStorage.ProposalType);
    function getProposalPeriod(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);
    function getWithdrawalStates(bytes32 proposalId) external view returns (IProposalStorage.WithdrawalStates);
    function getWithdrawalAmount(bytes32 proposalId) external view returns (uint256);
    function withdraw(bytes32 proposalId) external;
}
