// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

contract ProposalStorage is Component, IProposalStorage {
    string public constant COMPONENT_ID = "ProposalStorage";
    bytes32[] private _keys;
    mapping(bytes32 => ProposalData) private _proposals;

    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.PROPOSAL_STORAGE_ID(), address(this));
    }

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_proposals[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    function createProposal(ProposalCreateData calldata data) external override onlyReceptionController {
        require(data.proposalId != bytes32(0x0), "E2003");
        require(_proposals[data.proposalId].proposalId == bytes32(0x00), "E2004");
        require(data.proposer != address(0x0), "E2203");
        require(data.proposalType == ProposalType.FUND || data.proposalType == ProposalType.SYSTEM, "E2204");

        ProposalData storage proposal = _proposals[data.proposalId];
        proposal.states = ProposalStates.CREATED;
        proposal.proposalType = data.proposalType;
        proposal.title = data.title;
        proposal.proposer = data.proposer;
        proposal.proposalId = data.proposalId;
        proposal.documentId = data.documentId;
        proposal.sendVoteCost = false;

        uint256 ONE_DAY = 86400;

        if (data.proposalType == ProposalType.FUND) {
            proposal.period = ProposalPeriod.ASSESSMENT;
            proposal.beginAssess = block.timestamp;
            proposal.endAssess = block.timestamp + ONE_DAY * data.assessmentPeriod;
            proposal.beginVote = proposal.endAssess;
            proposal.endVote = proposal.beginVote + ONE_DAY * data.votePeriod;
            proposal.fundAmount = data.fundAmount;
        } else {
            proposal.period = ProposalPeriod.VOTE;
            proposal.states = ProposalStates.FINISHED_ASSESSMENT;
            proposal.assessmentResult = AssessmentResult.APPROVED;
            proposal.beginAssess = 0;
            proposal.endAssess = 0;
            proposal.beginVote = block.timestamp;
            proposal.endVote = proposal.beginVote + ONE_DAY * data.votePeriod;
            proposal.fundAmount = 0;
        }

        _keys.push(data.proposalId);

        if (data.proposalType == ProposalType.SYSTEM) {
            getCommonsBudget().sendVoteCost(proposal.proposalId);
        }
    }

    function getProposal(bytes32 proposalId) external view override returns (ProposalData memory) {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        return _proposals[proposalId];
    }

    function getProposalByIndex(uint256 idx) external view override returns (ProposalData memory) {
        require(idx < _keys.length, "E2002");
        return _proposals[_keys[idx]];
    }

    function getProposalList(
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (ProposalData[] memory) {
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

    function getPeriod(bytes32 proposalId) external view override returns (ProposalPeriod) {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        return (_proposals[proposalId].period);
    }

    function getPeriodToTransition(bytes32 proposalId) external view override returns (ProposalPeriod) {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        ProposalData storage proposal = _proposals[proposalId];
        ProposalPeriod period = proposal.period;
        if (period == ProposalPeriod.ASSESSMENT) {
            if (proposal.endAssess < block.timestamp) {
                period = ProposalPeriod.VOTE;
            }
        }
        if (period == ProposalPeriod.VOTE) {
            if (proposal.endVote < block.timestamp) {
                period = ProposalPeriod.WITHDRAWAL;
            }
        }
        if (period == ProposalPeriod.WITHDRAWAL) {
            if (proposal.withdrawalStates == WithdrawalStates.FINISHED) {
                period = ProposalPeriod.FINISHED;
            }
        }

        return (period);
    }

    function transition(bytes32 proposalId) external override onlyController {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        ProposalData storage proposal = _proposals[proposalId];
        if (proposal.period == ProposalPeriod.ASSESSMENT) {
            if (proposal.endAssess < block.timestamp) {
                proposal.states == ProposalStates.FINISHED_ASSESSMENT;
                proposal.assessmentResult = getAssessmentStorage().getAssessmentResult(proposalId);
                if (proposal.assessmentResult == AssessmentResult.APPROVED) {
                    proposal.period = ProposalPeriod.VOTE;
                    getCommonsBudget().sendVoteCost(proposal.proposalId);
                } else {
                    proposal.period = ProposalPeriod.NONE;
                }
            }
        }

        if (proposal.period == ProposalPeriod.VOTE) {
            if (proposal.endVote < block.timestamp) {
                proposal.states == ProposalStates.FINISHED_VOTE;
                proposal.voteResult = getVoteStorage().getVoteResult(proposalId);

                if (proposal.voteResult == VoteResult.APPROVED) {
                    proposal.period = ProposalPeriod.WITHDRAWAL;
                } else {
                    proposal.period = ProposalPeriod.NONE;
                }
            }
        }

        if (proposal.period == ProposalPeriod.WITHDRAWAL) {
            if (proposal.withdrawalStates == WithdrawalStates.FINISHED) {
                proposal.states == ProposalStates.FINISHED_WITHDRAWAL;
                proposal.period = ProposalPeriod.FINISHED;
            }
        }
    }

    function updateWithdrawalStates(bytes32 proposalId) external override onlyCommonsBudget {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        ProposalData storage proposal = _proposals[proposalId];

        require(proposal.proposalType == ProposalType.FUND, "E2021");
        require(proposal.period == ProposalPeriod.WITHDRAWAL, "E2022");
        require(proposal.withdrawalStates == WithdrawalStates.NONE, "E2023");

        proposal.withdrawalStates = WithdrawalStates.FINISHED;
        proposal.states == ProposalStates.FINISHED_WITHDRAWAL;
        proposal.period = ProposalPeriod.FINISHED;
    }

    function updateSendVoteCost(bytes32 proposalId) external override onlyCommonsBudget {
        require(_proposals[proposalId].proposalId == proposalId, "E2001");
        ProposalData storage proposal = _proposals[proposalId];
        proposal.sendVoteCost = true;
    }
}
