// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ICommonsBudget.sol";

import "../component/AddressStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract CommonsBudget is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, ICommonsBudget {
    event Received(address, uint256);
    event Withdrawn(bytes32 proposalId, address proposer, uint256 amount);
    event SentVoteCost(bytes32 proposalId, uint256 amount, uint256 length);

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.COMMONS_BUDGET_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function withdraw(bytes32 proposalId, address proposer) external override onlyExecutionManager {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "1301");
        require(proposal.proposalType == IProposalStorage.ProposalType.FUND, "1302");
        require(proposal.period == IProposalStorage.ProposalPeriod.EXECUTION, "1303");
        require(proposal.executionStates == IProposalStorage.ExecutionStates.NONE, "1304");
        require(proposal.proposer == proposer, "1305");

        if (address(this).balance < proposal.fundAmount)
            getIssuedContract().transferBudget(proposal.fundAmount - address(this).balance);

        payable(proposer).transfer(proposal.fundAmount);
        getProposalStorage().updateExecutionStates(proposalId);

        emit Withdrawn(proposalId, proposer, proposal.fundAmount);
    }

    function sendVoteCost(bytes32 proposalId) external override onlyProposalStorage {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        if (proposal.sendVoteCost) return;
        if (proposal.states != IProposalStorage.ProposalStates.OPENED) return;

        IParamStorage.ParamValue memory value = getParamStorage().getVoteCost();

        IParticipantStorage participantStorage = getParticipantStorage();
        uint256 length = participantStorage.getVoterLength(proposalId);
        uint256 totalAmount = (length * value.value) / value.multiple;

        if (address(this).balance < totalAmount)
            getIssuedContract().transferBudget(totalAmount - address(this).balance);

        for (uint256 idx = 0; idx < length; idx++) {
            address voter = participantStorage.getVoterByIndex(proposalId, idx, SortType.ASC);
            payable(voter).transfer(value.value / value.multiple);
        }
        getProposalStorage().updateSendVoteCost(proposalId);

        emit SentVoteCost(proposalId, value.value / value.multiple, length);
    }
}
