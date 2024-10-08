// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ICommonsBudget.sol";

import "../component/AddressStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract CommonsBudget is Component, ICommonsBudget {
    event Received(address, uint256);
    event Withdrawn(bytes32 proposalId, address proposer, uint256 amount);
    event SentVoteCost(bytes32 proposalId, uint256 amount, uint256 length);

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.COMMONS_BUDGET_ID(), address(this));
    }

    function withdraw(bytes32 proposalId, address proposer) external override onlyWithdrawalManager {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "E2002");
        require(proposal.proposalType == IProposalStorage.ProposalType.FUND, "E2021");
        require(proposal.period == IProposalStorage.ProposalPeriod.WITHDRAWAL, "E2022");
        require(proposal.withdrawalStates == IProposalStorage.WithdrawalStates.NONE, "E2023");
        require(proposal.proposer == proposer, "E2024");

        payable(proposer).transfer(proposal.fundAmount);
        getProposalStorage().updateWithdrawalStates(proposalId);

        emit Withdrawn(proposalId, proposer, proposal.fundAmount);
    }

    function sendVoteCost(bytes32 proposalId) external override onlyProposalStorage {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        if (proposal.sendVoteCost) return;
        if (proposal.states != IProposalStorage.ProposalStates.OPENED) return;

        IParamStorage.ParamValue memory value = getParamStorage().getVoterFee();

        IParticipantStorage participantStorage = getParticipantStorage();
        uint256 length = participantStorage.getVoterLength(proposalId);
        for (uint256 idx = 0; idx < length; idx++) {
            address voter = participantStorage.getVoterByIndex(proposalId, idx);
            payable(voter).transfer(value.value / value.multiple);
        }
        getProposalStorage().updateSendVoteCost(proposalId);

        emit SentVoteCost(proposalId, value.value / value.multiple, length);
    }
}
