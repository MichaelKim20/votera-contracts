// SPDX-License-Identifier: AGPL-3.0-or-later

pragma solidity 0.8.16;

import "bosagora-deposit-contract/contracts/DepositContract.sol";

import "commons-budget-contract/contracts/IIssuedContract.sol";
import "commons-budget-contract/contracts/IssuedContract.sol";

import "votera-contracts/contracts/component/AddressStorage.sol";
import "votera-contracts/contracts/component/Component.sol";

import "votera-contracts/contracts/controller/AssessmentController.sol";
import "votera-contracts/contracts/controller/ReceptionController.sol";
import "votera-contracts/contracts/controller/VoteController.sol";
import "votera-contracts/contracts/controller/ReceptionControllerV2.sol";
import "votera-contracts/contracts/controller/VoteControllerV2.sol";

import "votera-contracts/contracts/manager/BudgetManager.sol";
import "votera-contracts/contracts/manager/ExecutionManager.sol";
import "votera-contracts/contracts/manager/ParticipantManager.sol";
import "votera-contracts/contracts/manager/EvaluatorManager.sol";

import "votera-contracts/contracts/storage/AssessmentStorage.sol";
import "votera-contracts/contracts/storage/ParamStorage.sol";
import "votera-contracts/contracts/storage/ParticipantStorage.sol";
import "votera-contracts/contracts/storage/ProposalStorage.sol";
import "votera-contracts/contracts/storage/VoteStorage.sol";
import "votera-contracts/contracts/storage/EvaluatorStorage.sol";
