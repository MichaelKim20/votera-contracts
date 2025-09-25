// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ReceptionController.sol";
import "./IReceptionControllerV2.sol";

import "../lib/VoteraConst.sol";

import "../storage/IParticipantStorageV2.sol";

/// @notice 제안서에 대한 프론트엔드에서 필요한 기능을 제공한다.
contract ReceptionControllerV2 is ReceptionController, IReceptionControllerV2 {
    function createParticipantPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external override {
        address storageAddress = addressStorage.getAddress(VoteraConst.PARTICIPANT_STORAGE_ID());
        require(storageAddress != address(0), "2004");
        IParticipantStorageV2(storageAddress).createParticipantPart(proposalId, startIndex, endIndex);
    }
}
