// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IAssessmentStorage.sol";
import "../storage/IParamStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IVoteStorage.sol";

import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";

import "../service/ICommonsBudget.sol";

import "../manager/IParticipantManager.sol";
import "../manager/IExecutionManager.sol";

import "./AddressStorage.sol";

import "../lib/VoteraConst.sol";

import "commons-budget-contract/contracts/IIssuedContract.sol";

import "./IComponent.sol";

contract Component is IComponent {
    AddressStorage internal addressStorage;

    constructor(address addr) {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
    }

    modifier onlyAssessmentController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID()), "1051");
        _;
    }

    modifier onlyReceptionController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID()), "1052");
        _;
    }

    modifier onlyVoteController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID()), "1061");
        _;
    }

    modifier onlyController() {
        require(
            msg.sender == addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID()) ||
                msg.sender == addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID()) ||
                msg.sender == addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID()),
            "1054"
        );
        _;
    }

    modifier onlyParticipantManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.PARTICIPANT_MANAGER_ID()), "1061");
        _;
    }

    modifier onlyCommonsBudget() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.COMMONS_BUDGET_ID()), "1062");
        _;
    }

    modifier onlyExecutionManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.EXECUTION_MANAGER_ID()), "1063");
        _;
    }

    modifier onlyProposalStorage() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID()), "1064");
        _;
    }

    function getIssuedContract() internal view returns (IIssuedContract) {
        return IIssuedContract(addressStorage.getAddress("IssuedContract"));
    }

    function getAssessmentStorage() internal view returns (IAssessmentStorage) {
        return IAssessmentStorage(addressStorage.getAddress(VoteraConst.ASSESSMENT_STORAGE_ID()));
    }

    function getParamStorage() internal view returns (IParamStorage) {
        return IParamStorage(addressStorage.getAddress(VoteraConst.PARAM_STORAGE_ID()));
    }

    function getParticipantStorage() internal view returns (IParticipantStorage) {
        return IParticipantStorage(addressStorage.getAddress(VoteraConst.PARTICIPANT_STORAGE_ID()));
    }

    function getProposalStorage() internal view returns (IProposalStorage) {
        return IProposalStorage(addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID()));
    }

    function getVoteStorage() internal view returns (IVoteStorage) {
        return IVoteStorage(addressStorage.getAddress(VoteraConst.VOTE_STORAGE_ID()));
    }

    function getAssessmentController() internal view returns (IAssessmentController) {
        return IAssessmentController(addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID()));
    }

    function getReceptionController() internal view returns (IReceptionController) {
        return IReceptionController(addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID()));
    }

    function getVoteController() internal view returns (IVoteController) {
        return IVoteController(addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID()));
    }

    function getCommonsBudget() internal view returns (ICommonsBudget) {
        return ICommonsBudget(addressStorage.getAddress(VoteraConst.COMMONS_BUDGET_ID()));
    }

    function getParticipantManager() internal view returns (IParticipantManager) {
        return IParticipantManager(addressStorage.getAddress(VoteraConst.PARTICIPANT_MANAGER_ID()));
    }

    function getExecutionManager() internal view returns (IExecutionManager) {
        return IExecutionManager(addressStorage.getAddress(VoteraConst.EXECUTION_MANAGER_ID()));
    }
}
