// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParticipantStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract ParticipantStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IParticipantStorage {
    address[] private _participants;
    mapping(address => uint256) private _indexes;

    event AddedParticipant(address addr);
    event RemovedParticipant(address addr);

    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARTICIPANT_STORAGE_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function getParticipant(uint256 idx) external view override returns (address) {
        require(idx < _participants.length, "1114");
        return _participants[idx];
    }

    function addParticipants(address[] calldata items) external override onlyParticipantManager {
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx] != address(0x0)) _addParticipant(items[idx]);
        }
    }

    function addParticipant(address item) external override onlyParticipantManager {
        require(item != address(0x0), "1105");
        _addParticipant(item);
    }

    function _addParticipant(address item) internal {
        uint256 idx = _indexes[item];
        if (idx >= _participants.length || _participants[idx] != item) {
            _participants.push(item);
            _indexes[item] = _participants.length - 1;

            emit AddedParticipant(item);
        }
    }

    function removeParticipants(address[] calldata items) external override onlyParticipantManager {
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx] != address(0x0)) _removeParticipant(items[idx]);
        }
    }

    function removeParticipant(address item) external override onlyParticipantManager {
        require(item != address(0x0), "1105");
        _removeParticipant(item);
    }

    function _removeParticipant(address item) internal {
        uint256 idx = _indexes[item];
        if (idx < _participants.length && _participants[idx] == item) {
            if (_participants.length > 0) {
                uint256 lastIdx = _participants.length - 1;
                address lastKey = _participants[lastIdx];
                _participants[idx] = _participants[lastIdx];
                _indexes[lastKey] = idx;
            }
            _participants.pop();

            emit RemovedParticipant(item);
        }
    }

    function getLength() external view override returns (uint256) {
        return _participants.length;
    }

    function getParticipantList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        uint256 length = _participants.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        address[] memory res = new address[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            res[idx - first] = _participants[sortType == SortType.ASC ? idx : _participants.length - idx - 1];
        }
        return res;
    }

    struct ParticipantPackage {
        bytes32 proposalId;
        address[] participants;
        mapping(address => bool) exists;
    }
    mapping(bytes32 => ParticipantPackage) private _participantPackages;

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_participantPackages[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    function createParticipant(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_participantPackages[proposalId].proposalId == bytes32(0x00), "1104");

        ParticipantPackage storage package = _participantPackages[proposalId];
        package.proposalId = proposalId;
        package.participants = new address[](_participants.length);
        for (uint i = 0; i < _participants.length; i++) {
            package.participants[i] = _participants[i];
            package.exists[_participants[i]] = true;
        }
    }

    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view override returns (address) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        require(idx < _participantPackages[proposalId].participants.length, "1114");
        return
            _participantPackages[proposalId].participants[
                sortType == SortType.ASC ? idx : _participantPackages[proposalId].participants.length - idx - 1
            ];
    }

    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        uint256 length = _participantPackages[proposalId].participants.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        address[] memory res = new address[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            res[idx - first] = _participantPackages[proposalId].participants[
                sortType == SortType.ASC ? idx : _participantPackages[proposalId].participants.length - idx - 1
            ];
        }
        return res;
    }

    function getVoterLength(bytes32 proposalId) external view override returns (uint256) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        return _participantPackages[proposalId].participants.length;
    }

    function isVoter(bytes32 proposalId, address item) external view override returns (bool) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        return _participantPackages[proposalId].exists[item];
    }
}
