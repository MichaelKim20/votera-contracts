// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IStorage {
    function setAssessmentController(address controllerAddress) external;
    function setReceptionController(address controllerAddress) external;
    function setVoteController(address controllerAddress) external;
}
