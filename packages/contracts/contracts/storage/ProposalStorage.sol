// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "./IProposalStorage.sol";

contract ProposalStorage is IProposalStorage {
    ProposalData[] private _proposals;
    mapping(bytes32 => uint256) private _indexes;

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        uint256 idx = _indexes[proposalId];
        if (idx >= _proposals.length || _proposals[_indexes[proposalId]].states == ProposalStates.INVALID) return true;
        else return false;
    }

    function createProposal(ProposalCreateData calldata data) external override {
        uint256 idx = _indexes[data.proposalId];
        require(idx >= _proposals.length || _proposals[idx].states == ProposalStates.INVALID, "E1201");
        require(data.proposer != address(0x0), "E1202");
        require(data.proposalType == ProposalType.FUND || data.proposalType == ProposalType.SYSTEM, "E1203");

        ProposalData memory proposal;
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

        _proposals.push(proposal);
        _indexes[proposal.proposalId] = _proposals.length - 1;
    }

    function getItemById(bytes32 proposalId) external view override returns (ProposalData memory) {
        uint256 idx = _indexes[proposalId];
        if (_proposals[idx].proposalId == proposalId) {
            return _proposals[idx];
        } else {
            ProposalData memory blank;
            return blank;
        }
    }

    function getItemByIndex(uint256 idx) external view override returns (ProposalData memory) {
        if (idx < _proposals.length) {
            return _proposals[idx];
        } else {
            ProposalData memory blank;
            return blank;
        }
    }

    function getLength() external view override returns (uint256) {
        return _proposals.length;
    }

    function updateProposalStates(bytes32 proposalId, ProposalStates states) external {
        uint256 idx = _indexes[proposalId];
        if (_proposals[idx].proposalId == proposalId) {
            _proposals[idx].states = states;
        } else {
            revert("E1204");
        }
    }

    function updateProposalResult(bytes32 proposalId, ProposalResult result) external {
        uint256 idx = _indexes[proposalId];
        if (_proposals[idx].proposalId == proposalId) {
            _proposals[idx].proposalResult = result;
        } else {
            revert("E1204");
        }
    }
}
