// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";

contract ProposalStorage is IProposalStorage {
    bytes32[] private _keys;
    mapping(bytes32 => ProposalData) private _proposals;

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_proposals[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    function createProposal(ProposalCreateData calldata data) external override {
        require(data.proposalId != bytes32(0x0), "E1003");
        require(_proposals[data.proposalId].proposalId == bytes32(0x00), "E1004");
        require(data.proposer != address(0x0), "E1203");
        require(data.proposalType == ProposalType.FUND || data.proposalType == ProposalType.SYSTEM, "E1204");

        ProposalData storage proposal = _proposals[data.proposalId];
        proposal.states = ProposalStates.CREATED;
        proposal.proposalType = data.proposalType;
        proposal.proposer = data.proposer;
        proposal.title = data.title;
        proposal.proposalId = data.proposalId;
        proposal.fundAmount = data.fundAmount;
        proposal.beginAssess = data.beginAssess;
        proposal.endAssess = data.endAssess;
        proposal.beginVote = data.beginVote;
        proposal.endVote = data.endVote;

        _keys.push(data.proposalId);
    }

    function getItemById(bytes32 proposalId) external view override returns (ProposalData memory) {
        require(_proposals[proposalId].proposalId == proposalId, "E1001");
        return _proposals[proposalId];
    }

    function getItemByIndex(uint256 idx) external view override returns (ProposalData memory) {
        require(idx < _keys.length, "E1002");
        return _proposals[_keys[idx]];
    }

    function getItemList(uint256 startIndex, uint256 endIndex) external view override returns (ProposalData[] memory) {
        uint256 length = _keys.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        ProposalData[] memory res = new ProposalData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            bytes32 proposalId = _keys[idx];
            res[idx - first] = _proposals[proposalId];
        }
        return res;
    }

    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    function updateProposalStates(bytes32 proposalId, ProposalStates states) external {
        require(_proposals[proposalId].proposalId == proposalId, "E1001");
        _proposals[proposalId].states = states;
    }

    function updateProposalResult(bytes32 proposalId, ProposalResult result) external {
        require(_proposals[proposalId].proposalId == proposalId, "E1001");
        _proposals[proposalId].proposalResult = result;
    }
}
