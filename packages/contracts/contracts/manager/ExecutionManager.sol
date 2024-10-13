// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IExecutionManager.sol";
import "../storage/IProposalStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract ExecutionManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IExecutionManager {
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.EXECUTION_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function getProposalType(bytes32 proposalId) external view override returns (IProposalStorage.ProposalType) {
        return getProposalStorage().getProposal(proposalId).proposalType;
    }

    function getProposalPeriod(bytes32 proposalId) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getProposal(proposalId).period;
    }

    function getExecutionStates(bytes32 proposalId) external view override returns (IProposalStorage.ExecutionStates) {
        return getProposalStorage().getProposal(proposalId).executionStates;
    }

    function getWithdrawalAmount(bytes32 proposalId) external view override returns (uint256) {
        return getProposalStorage().getProposal(proposalId).fundAmount;
    }

    function canBeWithdrawn(bytes32 proposalId) external view override returns (bool) {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        if (
            proposal.proposalType == IProposalStorage.ProposalType.FUND &&
            proposal.period == IProposalStorage.ProposalPeriod.EXECUTION &&
            proposal.executionStates == IProposalStorage.ExecutionStates.NONE
        ) {
            return true;
        } else {
            return false;
        }
    }

    function canBeExecute(bytes32 proposalId) external view override returns (bool) {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        if (
            proposal.period == IProposalStorage.ProposalPeriod.EXECUTION &&
            proposal.executionStates == IProposalStorage.ExecutionStates.NONE
        ) {
            return true;
        } else {
            return false;
        }
    }

    function execute(bytes32 proposalId) external override {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        if (proposal.proposalType == IProposalStorage.ProposalType.FUND) {
            getBudgetManager().withdraw(proposalId, msg.sender);
        } else if (proposal.systemType == IProposalStorage.SystemProposalType.PARAMETER) {
            getParamStorage().changeParams(proposalId);
        }
    }
}
