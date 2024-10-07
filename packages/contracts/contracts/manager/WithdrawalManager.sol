// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IWithdrawalManager.sol";
import "../storage/IProposalStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract WithdrawalManager is Component, IWithdrawalManager {
    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.WITHDRAWAL_MANAGER_ID(), address(this));
    }

    function getProposalType(bytes32 proposalId) external view override returns (IProposalStorage.ProposalType) {
        return getProposalStorage().getProposal(proposalId).proposalType;
    }

    function getProposalPeriod(bytes32 proposalId) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getProposal(proposalId).period;
    }

    function getWithdrawalStates(
        bytes32 proposalId
    ) external view override returns (IProposalStorage.WithdrawalStates) {
        return getProposalStorage().getProposal(proposalId).withdrawalStates;
    }

    function getWithdrawalAmount(bytes32 proposalId) external view override returns (uint256) {
        return getProposalStorage().getProposal(proposalId).fundAmount;
    }

    function canBeWithdrawn(bytes32 proposalId) external view override returns (bool) {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        if (
            proposal.proposalType == IProposalStorage.ProposalType.FUND &&
            proposal.period == IProposalStorage.ProposalPeriod.WITHDRAWAL &&
            proposal.withdrawalStates == IProposalStorage.WithdrawalStates.NONE
        ) {
            return true;
        } else {
            return false;
        }
    }

    function withdraw(bytes32 proposalId) external override {
        getCommonsBudget().withdraw(proposalId, msg.sender);
    }
}
