// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "../storage/IAssessmentStorage.sol";
import "../storage/IParamStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IVoteStorage.sol";

import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";

import "../service/ICommonsBudget.sol";

import "./AddressStorage.sol";

contract Component {
    AddressStorage internal addressStorage;

    string public constant KEY_ASSESSMENT_CONTROLLER = "AssessmentController";
    string public constant KEY_RECEPTION_CONTROLLER = "ReceptionController";
    string public constant KEY_VOTE_CONTROLLER = "VoteController";
    string public constant KEY_COMMONS_BUDGET = "CommonsBudget";
    string public constant KEY_ASSESSMENT_STORAGE = "AssessmentStorage";
    string public constant KEY_PARAM_STORAGE = "ParamStorage";
    string public constant KEY_PARTICIPANT_STORAGE = "ParticipantStorage";
    string public constant KEY_PROPOSAL_STORAGE = "ProposalStorage";
    string public constant KEY_VOTE_STORAGE = "VoteStorage";

    constructor(address addr) {
        require(addr != address(0x0), "E9000");
        addressStorage = AddressStorage(addr);
    }

    modifier onlyAssessmentController() {
        require(msg.sender == addressStorage.getAddress(KEY_ASSESSMENT_CONTROLLER), "E1051");
        _;
    }

    modifier onlyReceptionController() {
        require(msg.sender == addressStorage.getAddress(KEY_RECEPTION_CONTROLLER), "E1052");
        _;
    }

    modifier onlyVoteController() {
        require(msg.sender == addressStorage.getAddress(KEY_VOTE_CONTROLLER), "E1053");
        _;
    }

    modifier onlyController() {
        require(
            msg.sender == addressStorage.getAddress(KEY_ASSESSMENT_CONTROLLER) ||
                msg.sender == addressStorage.getAddress(KEY_RECEPTION_CONTROLLER) ||
                msg.sender == addressStorage.getAddress(KEY_VOTE_CONTROLLER),
            "E1054"
        );
        _;
    }

    function getAssessmentStorage() internal view returns (IAssessmentStorage) {
        return IAssessmentStorage(addressStorage.getAddress(KEY_ASSESSMENT_STORAGE));
    }

    function getParamStorage() internal view returns (IParamStorage) {
        return IParamStorage(addressStorage.getAddress(KEY_PARAM_STORAGE));
    }

    function getParticipantStorage() internal view returns (IParticipantStorage) {
        return IParticipantStorage(addressStorage.getAddress(KEY_PARTICIPANT_STORAGE));
    }

    function getProposalStorage() internal view returns (IProposalStorage) {
        return IProposalStorage(addressStorage.getAddress(KEY_PROPOSAL_STORAGE));
    }

    function getVoteStorage() internal view returns (IVoteStorage) {
        return IVoteStorage(addressStorage.getAddress(KEY_VOTE_STORAGE));
    }

    function getAssessmentController() internal view returns (IAssessmentController) {
        return IAssessmentController(addressStorage.getAddress(KEY_ASSESSMENT_CONTROLLER));
    }

    function getReceptionController() internal view returns (IReceptionController) {
        return IReceptionController(addressStorage.getAddress(KEY_RECEPTION_CONTROLLER));
    }

    function getVoteController() internal view returns (IVoteController) {
        return IVoteController(addressStorage.getAddress(KEY_VOTE_CONTROLLER));
    }

    function getCommonsBudget() internal view returns (ICommonsBudget) {
        return ICommonsBudget(addressStorage.getAddress(KEY_COMMONS_BUDGET));
    }
}
