// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "./IParticipantStorage.sol";

contract ParticipantStorage is IParticipantStorage {
    address[] private _participants;
    mapping(address => uint256) private _indexes;

    function getParticipant(uint256 idx) external view override returns (address) {
        if (idx < _participants.length) return _participants[idx];
        else return address(0x0);
    }

    function addParticipant(address item) external override {
        _participants.push(item);
        _indexes[item] = _participants.length - 1;
    }

    function removeParticipant(address item) external override {
        uint256 idx = _indexes[item];
        if (_participants[idx] == item) {
            if (_participants.length > 0) {
                uint256 lastIdx = _participants.length - 1;
                address lastKey = _participants[lastIdx];
                _participants[idx] = _participants[lastIdx];
                _indexes[lastKey] = idx;
            }
            _participants.pop();
        }
    }

    function getLength() external view override returns (uint256) {
        return _participants.length;
    }

    struct ParticipantPackage {
        bool enabled;
        address[] participants;
        mapping(address => bool) exists;
    }
    mapping(bytes32 => ParticipantPackage) private _participantPackages;

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        return !_participantPackages[proposalId].enabled;
    }

    function createParticipantPackage(bytes32 proposalId) external override {
        require(!_participantPackages[proposalId].enabled, "E1101");

        ParticipantPackage storage package = _participantPackages[proposalId];
        package.enabled = true;
        package.participants = new address[](_participants.length);
        for (uint i = 0; i < _participants.length; i++) {
            package.participants[i] = _participants[i];
            package.exists[_participants[i]] = true;
        }
    }

    function getItemOfProposal(bytes32 proposalId, uint256 idx) external view override returns (address) {
        if (_participantPackages[proposalId].enabled) {
            if (idx < _participantPackages[proposalId].participants.length) {
                return _participantPackages[proposalId].participants[idx];
            } else {
                return address(0x0);
            }
        } else {
            return address(0x0);
        }
    }

    function getLengthOfProposal(bytes32 proposalId) external view override returns (uint256) {
        if (_participantPackages[proposalId].enabled) {
            return _participantPackages[proposalId].participants.length;
        } else {
            return 0;
        }
    }

    function isParticipantOfProposal(bytes32 proposalId, address item) external view override returns (bool) {
        if (_participantPackages[proposalId].enabled) {
            return _participantPackages[proposalId].exists[item];
        } else {
            return false;
        }
    }
}
