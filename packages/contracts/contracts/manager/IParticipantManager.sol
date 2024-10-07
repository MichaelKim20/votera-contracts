// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IParticipantManager {
    function getParticipant(uint256 idx) external view returns (address);
    function addParticipant(address item) external;
    function removeParticipant(address item) external;
}
