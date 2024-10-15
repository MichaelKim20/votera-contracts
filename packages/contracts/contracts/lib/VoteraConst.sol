// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

/// @notice 각종 상수들을 제공합니다.
library VoteraConst {
    string public constant _ASSESSMENT_CONTROLLER_ID = "AssessmentController";
    string public constant _RECEPTION_CONTROLLER_ID = "ReceptionController";
    string public constant _VOTE_CONTROLLER_ID = "VoteController";
    string public constant _BUDGET_MANAGER_ID = "BudgetManager";
    string public constant _ASSESSMENT_STORAGE_ID = "AssessmentStorage";
    string public constant _PARAM_STORAGE_ID = "ParamStorage";
    string public constant _PARTICIPANT_STORAGE_ID = "ParticipantStorage";
    string public constant _PROPOSAL_STORAGE_ID = "ProposalStorage";
    string public constant _VOTE_STORAGE_ID = "VoteStorage";
    string public constant _PARTICIPANT_MANAGER_ID = "ParticipantManager";
    string public constant _EXECUTION_MANAGER_ID = "ExecutionManager";

    function ASSESSMENT_CONTROLLER_ID() internal pure returns (string memory) {
        return _ASSESSMENT_CONTROLLER_ID;
    }

    function RECEPTION_CONTROLLER_ID() internal pure returns (string memory) {
        return _RECEPTION_CONTROLLER_ID;
    }

    function VOTE_CONTROLLER_ID() internal pure returns (string memory) {
        return _VOTE_CONTROLLER_ID;
    }

    function BUDGET_MANAGER_ID() internal pure returns (string memory) {
        return _BUDGET_MANAGER_ID;
    }

    function ASSESSMENT_STORAGE_ID() internal pure returns (string memory) {
        return _ASSESSMENT_STORAGE_ID;
    }

    function PARAM_STORAGE_ID() internal pure returns (string memory) {
        return _PARAM_STORAGE_ID;
    }

    function PARTICIPANT_STORAGE_ID() internal pure returns (string memory) {
        return _PARTICIPANT_STORAGE_ID;
    }

    function PROPOSAL_STORAGE_ID() internal pure returns (string memory) {
        return _PROPOSAL_STORAGE_ID;
    }

    function VOTE_STORAGE_ID() internal pure returns (string memory) {
        return _VOTE_STORAGE_ID;
    }

    function PARTICIPANT_MANAGER_ID() internal pure returns (string memory) {
        return _PARTICIPANT_MANAGER_ID;
    }

    function EXECUTION_MANAGER_ID() internal pure returns (string memory) {
        return _EXECUTION_MANAGER_ID;
    }
}
