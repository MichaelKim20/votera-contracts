// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParticipantManager.sol";
import "../storage/IParticipantStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract ParticipantManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IParticipantManager {
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARTICIPANT_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function getParticipant(uint256 idx) external view override returns (address) {
        return getParticipantStorage().getParticipant(idx);
    }

    function addParticipants(address[] calldata items) external override {
        getParticipantStorage().addParticipants(items);
    }

    function addParticipant(address item) external override {
        getParticipantStorage().addParticipant(item);
    }

    function removeParticipants(address[] calldata items) external override {
        getParticipantStorage().removeParticipants(items);
    }

    function removeParticipant(address item) external override {
        getParticipantStorage().removeParticipant(item);
    }
}
