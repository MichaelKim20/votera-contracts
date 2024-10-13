// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IReceptionController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";

import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract ReceptionController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IReceptionController {
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.RECEPTION_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        return getProposalStorage().isAvailableProposalId(proposalId);
    }

    function createProposal(ProposalCreateData calldata data) external payable override {
        uint256 appropriateFee;
        if (data.proposalType == IProposalStorage.ProposalType.SYSTEM) {
            IParamStorage.ParamValue memory value = getParamStorage().getSystemProposalFee();
            appropriateFee = value.value / value.multiple;
        } else {
            IParamStorage.ParamValue memory value = getParamStorage().getFundProposalFee();
            appropriateFee = (data.fundAmount * value.value) / value.multiple;
        }
        require(msg.value >= appropriateFee, "1201");
        payable(address(getIssuedContract())).transfer(msg.value);
        IProposalStorage.ProposalCreateData memory createData;
        createData.proposalType = data.proposalType;
        createData.title = data.title;
        createData.description = data.description;
        createData.proposalId = data.proposalId;
        createData.fundAmount = data.fundAmount;
        createData.assessmentPeriod = data.assessmentPeriod;
        createData.votePeriod = data.votePeriod;
        createData.proposer = msg.sender;
        createData.systemType = data.systemType;
        createData.params = new IProposalStorage.SystemProposalParam[](data.params.length);
        for (uint256 idx = 0; idx < data.params.length; idx++) {
            createData.params[idx] = data.params[idx];
        }

        getParticipantStorage().createParticipant(createData.proposalId);
        getProposalStorage().createProposal(createData);
        getAssessmentStorage().createAssessment(createData.proposalId);
        getVoteStorage().createVote(createData.proposalId);
    }

    function getProposal(bytes32 proposalId) external view override returns (IProposalStorage.ProposalData memory) {
        return getProposalStorage().getProposal(proposalId);
    }

    function getProposalByIndex(
        uint256 idx,
        SortType sortType
    ) external view override returns (IProposalStorage.ProposalData memory) {
        return getProposalStorage().getProposalByIndex(idx, sortType);
    }

    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (IProposalStorage.ProposalData[] memory) {
        return getProposalStorage().getProposalList(startIndex, endIndex, sortType);
    }

    function getLength() external view override returns (uint256) {
        return getProposalStorage().getLength();
    }

    function transition(bytes32 proposalId) external override {
        getProposalStorage().transition(proposalId);
    }

    function getStates(bytes32 proposalId) external view override returns (IProposalStorage.ProposalStates) {
        return getProposalStorage().getStates(proposalId);
    }

    function getPeriod(bytes32 proposalId) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getPeriod(proposalId);
    }

    function getPeriodToTransition(
        bytes32 proposalId
    ) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getPeriodToTransition(proposalId);
    }
}
