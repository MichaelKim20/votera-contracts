// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ICommonsBudget.sol";

import "../component/AddressStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract CommonsBudget is Component, ICommonsBudget {
    event Received(address, uint256);

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.COMMONS_BUDGET_ID(), address(this));
    }

    function withdraw(bytes32 proposalId, address proposer) external override {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        require(proposal.proposalType == IProposalStorage.ProposalType.FUND, "E2021");
        require(proposal.period == IProposalStorage.ProposalPeriod.WITHDRAWAL, "E2022");
        require(proposal.withdrawalStates == IProposalStorage.WithdrawalStates.NONE, "E2023");
        require(proposal.proposer == proposer, "E2024");

        getProposalStorage().withdrawn(proposalId);
        payable(proposer).transfer(proposal.fundAmount);
    }
}
