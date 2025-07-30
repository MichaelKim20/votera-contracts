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

import "../manager/IBudgetManager.sol";

import "../manager/IParticipantManager.sol";
import "../manager/IExecutionManager.sol";
import "../manager/IEvaluatorManager.sol";

import "./AddressStorage.sol";

import "../lib/VoteraConst.sol";

import "commons-budget-contract/contracts/IIssuedContract.sol";

import "./IComponent.sol";

/// @notice 모든 컨트랙트는 이 클래스를 상속받는다. 이 클래스를 상속받으면 다른 컴포넌트에게 자신의 주소를 쉽게 공유할 수 있다.
abstract contract Component is IComponent {
    // 주소를 공유하기 위해 사용된다.
    AddressStorage internal addressStorage;

    modifier onlyAssessmentController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID()), "1051");
        _;
    }

    modifier onlyReceptionController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID()), "1052");
        _;
    }

    modifier onlyVoteController() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID()), "1053");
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

    modifier onlyBudgetManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID()), "1062");
        _;
    }

    modifier onlyExecutionManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.EXECUTION_MANAGER_ID()), "1063");
        _;
    }

    modifier onlyProposalStorage() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID()), "1066");
        _;
    }

    modifier onlyEvaluatorManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.EVALUATOR_MANAGER_ID()), "1061");
        _;
    }

    modifier whenNotPaused() {
        require(!addressStorage.paused(), "1181");
        _;
    }

    modifier whenPaused() {
        require(addressStorage.paused(), "1182");
        _;
    }

    /// @notice 발행된 커먼스버짓을 소유한 컨트랙트를 리턴한다.
    function getIssuedContract() internal view returns (IIssuedContract) {
        address contractAddress = addressStorage.getAddress("IssuedContract");
        require(contractAddress != address(0), "2001"); // Invalid IssuedContract address
        return IIssuedContract(contractAddress);
    }

    /// @notice 사전평가의 데이터가 저장된 컨트랙트를 리턴한다.
    function getAssessmentStorage() internal view returns (IAssessmentStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.ASSESSMENT_STORAGE_ID());
        require(storageAddress != address(0), "2002"); // Invalid assessment storage address
        return IAssessmentStorage(storageAddress);
    }

    /// @notice 파라메타 데이터가 저장된 컨트랙트를 리턴한다.
    function getParamStorage() internal view returns (IParamStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.PARAM_STORAGE_ID());
        require(storageAddress != address(0), "2003"); // Invalid param storage address
        return IParamStorage(storageAddress);
    }

    /// @notice 메인넷 노드의 검증자의 주소가 저장된 컨트랙트를 리턴한다.
    function getParticipantStorage() internal view returns (IParticipantStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.PARTICIPANT_STORAGE_ID());
        require(storageAddress != address(0), "2004"); // Invalid participant storage address
        return IParticipantStorage(storageAddress);
    }

    /// @notice 제안데이터가 저장된 컨트랙트를 리턴한다.
    function getProposalStorage() internal view returns (IProposalStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID());
        require(storageAddress != address(0), "2005"); // Invalid proposal storage address
        return IProposalStorage(storageAddress);
    }

    /// @notice 투표용지가 저장된 컨트랙트를 리턴한다.
    function getVoteStorage() internal view returns (IVoteStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.VOTE_STORAGE_ID());
        require(storageAddress != address(0), "2006"); // Invalid vote storage address
        return IVoteStorage(storageAddress);
    }

    /// @notice 프론트엔드에게 사전평가 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getAssessmentController() internal view returns (IAssessmentController) {
        address controllerAddress = addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID());
        require(controllerAddress != address(0), "2007"); // Invalid assessment controller address
        return IAssessmentController(controllerAddress);
    }

    /// @notice 프론트엔드에게 제안서작성과 제안서 정보제공 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getReceptionController() internal view returns (IReceptionController) {
        address controllerAddress = addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID());
        require(controllerAddress != address(0), "2008"); // Invalid reception controller address
        return IReceptionController(controllerAddress);
    }

    /// @notice 프론트엔드에게 투표용지 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getVoteController() internal view returns (IVoteController) {
        address controllerAddress = addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID());
        require(controllerAddress != address(0), "2009"); // Invalid vote controller address
        return IVoteController(controllerAddress);
    }

    /// @notice 커먼스버짓을 제안자에게 제공하는 컨트랙트를 리턴한다.
    function getBudgetManager() internal view returns (IBudgetManager) {
        address managerAddress = addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID());
        require(managerAddress != address(0), "2010"); // Invalid budget manager address
        return IBudgetManager(managerAddress);
    }

    /// @notice 유권자의 데이타를 관리하는 기능을 제공하는 컨트랙트를 리턴한다.
    function getParticipantManager() internal view returns (IParticipantManager) {
        address managerAddress = addressStorage.getAddress(VoteraConst.PARTICIPANT_MANAGER_ID());
        require(managerAddress != address(0), "2011"); // Invalid participant manager address
        return IParticipantManager(managerAddress);
    }

    /// @notice 승인된 제안에 대한 실행에 대한 기능을 제공하는 컨트랙트를 리턴한다.
    function getExecutionManager() internal view returns (IExecutionManager) {
        address managerAddress = addressStorage.getAddress(VoteraConst.EXECUTION_MANAGER_ID());
        require(managerAddress != address(0), "2012"); // Invalid execution manager address
        return IExecutionManager(managerAddress);
    }

    /// @notice 메인넷 노드의 검증자의 주소가 저장된 컨트랙트를 리턴한다.
    function getEvaluatorStorage() internal view returns (IEvaluatorStorage) {
        address storageAddress = addressStorage.getAddress(VoteraConst.EVALUATOR_STORAGE_ID());
        require(storageAddress != address(0), "2013"); // Invalid evaluator storage address
        return IEvaluatorStorage(storageAddress);
    }

    /// @notice 승인된 제안에 대한 실행에 대한 기능을 제공하는 컨트랙트를 리턴한다.
    function getEvaluatorManager() internal view returns (IEvaluatorManager) {
        address managerAddress = addressStorage.getAddress(VoteraConst.EVALUATOR_MANAGER_ID());
        require(managerAddress != address(0), "2014"); // Invalid evaluator manager address
        return IEvaluatorManager(managerAddress);
    }
}
