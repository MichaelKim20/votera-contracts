// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "./IStorage.sol";

import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";

contract Storage is IStorage {
    IAssessmentController internal assessmentController;
    bool internal isAssignedAssessmentController = false;

    IReceptionController internal receptionController;
    bool internal isAssignedReceptionController = false;

    IVoteController internal voteController;
    bool internal isAssignedVoteController = false;

    modifier onlyAssessmentController() {
        require(msg.sender == address(assessmentController), "E1051");
        _;
    }

    modifier onlyReceptionController() {
        require(msg.sender == address(receptionController), "E1052");
        _;
    }

    modifier onlyVoteController() {
        require(msg.sender == address(voteController), "E1053");
        _;
    }

    modifier onlyController() {
        require(
            msg.sender == address(assessmentController) ||
                msg.sender == address(receptionController) ||
                msg.sender == address(voteController),
            "E1054"
        );
        _;
    }

    function setAssessmentController(address controllerAddress) external override {
        require(!isAssignedAssessmentController, "E1061");
        assessmentController = IAssessmentController(controllerAddress);
        isAssignedAssessmentController = true;
    }

    function setReceptionController(address controllerAddress) external override {
        require(!isAssignedReceptionController, "E1062");
        receptionController = IReceptionController(controllerAddress);
        isAssignedReceptionController = true;
    }

    function setVoteController(address controllerAddress) external override {
        require(!isAssignedVoteController, "E1063");
        voteController = IVoteController(controllerAddress);
        isAssignedVoteController = true;
    }
}
