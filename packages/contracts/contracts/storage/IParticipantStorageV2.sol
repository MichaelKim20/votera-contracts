// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import { IParticipantStorage } from "./IParticipantStorage.sol";

interface IParticipantStorageV2 is IParticipantStorage {
    function createParticipantPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external;
}
