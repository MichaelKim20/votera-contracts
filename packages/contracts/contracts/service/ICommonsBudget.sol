// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface ICommonsBudget {
    function withdraw(bytes32 proposalId, address proposer) external;
    function sendVoteCost(bytes32 proposalId) external;
}
