// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParticipantManager.sol";
import "../storage/IParticipantStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract ParticipantManager is Component, IParticipantManager {
    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.PARTICIPANT_MANAGER_ID(), address(this));
    }

    function getParticipant(uint256 idx) external view override returns (address) {
        return getParticipantStorage().getParticipant(idx);
    }

    function addParticipant(address item) external override {
        getParticipantStorage().addParticipant(item);
    }

    function removeParticipant(address item) external override {
        getParticipantStorage().removeParticipant(item);
    }
}
