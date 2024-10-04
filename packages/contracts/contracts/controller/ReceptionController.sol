// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IReceptionController.sol";
import "./Controller.sol";

import "../storage/IStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";

contract ReceptionController is Controller, IReceptionController {
    constructor(ContractAddresses memory addresses) Controller(addresses) {
        IStorage(addresses.param).setReceptionController(address(this));
        IStorage(addresses.assessment).setReceptionController(address(this));
        IStorage(addresses.participant).setReceptionController(address(this));
        IStorage(addresses.vote).setReceptionController(address(this));
        IStorage(addresses.proposal).setReceptionController(address(this));
    }

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        return proposalStorage.isAvailableProposalId(proposalId);
    }

    function addProposal(ProposalCreateData calldata data) external payable override {
        uint256 appropriateFee;
        if (data.proposalType == IProposalStorage.ProposalType.SYSTEM) {
            IParamStorage.ParamValue memory value = paramStorage.getSystemProposalFee();
            appropriateFee = value.value / value.multiple;
        } else {
            IParamStorage.ParamValue memory value = paramStorage.getFundProposalFee();
            appropriateFee = (data.fundAmount * value.value) / value.multiple;
        }
        require(msg.value >= appropriateFee, "E5001");
        payable(address(commonsBudget)).transfer(msg.value);
        IProposalStorage.ProposalCreateData memory createData;
        createData.proposalType = data.proposalType;
        createData.title = data.title;
        createData.proposalId = data.proposalId;
        createData.fundAmount = data.fundAmount;
        createData.assessmentPeriod = data.assessmentPeriod;
        createData.votePeriod = data.votePeriod;
        createData.proposer = msg.sender;

        proposalStorage.createProposal(createData);
        assessmentStorage.createAssessment(createData.proposalId);
        participantStorage.createParticipant(createData.proposalId);
        voteStorage.createVote(createData.proposalId);
    }

    function getProposalById(bytes32 proposalId) external view override returns (IProposalStorage.ProposalData memory) {
        return proposalStorage.getItemById(proposalId);
    }

    function getProposalByIndex(uint256 idx) external view override returns (IProposalStorage.ProposalData memory) {
        return proposalStorage.getItemByIndex(idx);
    }

    function getProposalList(
        uint256 startIndex,
        uint256 endIndex
    ) external view override returns (IProposalStorage.ProposalData[] memory) {
        return proposalStorage.getItemList(startIndex, endIndex);
    }

    function getLength() external view override returns (uint256) {
        return proposalStorage.getLength();
    }
}
