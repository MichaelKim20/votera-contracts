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

    modifier onlyBudgetManager() {
        require(msg.sender == addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID()), "1062");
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

    /// @notice 발행된 커먼스버짓을 소유한 컨트랙트를 리턴한다.
    function getIssuedContract() internal view returns (IIssuedContract) {
        return IIssuedContract(addressStorage.getAddress("IssuedContract"));
    }

    /// @notice 사전평가의 데이터가 저장된 컨트랙트를 리턴한다.
    function getAssessmentStorage() internal view returns (IAssessmentStorage) {
        return IAssessmentStorage(addressStorage.getAddress(VoteraConst.ASSESSMENT_STORAGE_ID()));
    }

    /// @notice 파라메타 데이터가 저장된 컨트랙트를 리턴한다.
    function getParamStorage() internal view returns (IParamStorage) {
        return IParamStorage(addressStorage.getAddress(VoteraConst.PARAM_STORAGE_ID()));
    }

    /// @notice 메인넷 노드의 검증자의 주소가 저장된 컨트랙트를 리턴한다.
    function getParticipantStorage() internal view returns (IParticipantStorage) {
        return IParticipantStorage(addressStorage.getAddress(VoteraConst.PARTICIPANT_STORAGE_ID()));
    }

    /// @notice 제안데이터가 저장된 컨트랙트를 리턴한다.
    function getProposalStorage() internal view returns (IProposalStorage) {
        return IProposalStorage(addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID()));
    }

    /// @notice 투표용지가 저장된 컨트랙트를 리턴한다.
    function getVoteStorage() internal view returns (IVoteStorage) {
        return IVoteStorage(addressStorage.getAddress(VoteraConst.VOTE_STORAGE_ID()));
    }

    /// @notice 프론트엔드에게 사전평가 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getAssessmentController() internal view returns (IAssessmentController) {
        return IAssessmentController(addressStorage.getAddress(VoteraConst.ASSESSMENT_CONTROLLER_ID()));
    }

    /// @notice 프론트엔드에게 제안서작성과 제안서 정보제공 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getReceptionController() internal view returns (IReceptionController) {
        return IReceptionController(addressStorage.getAddress(VoteraConst.RECEPTION_CONTROLLER_ID()));
    }

    /// @notice 프론트엔드에게 투표용지 관련 기능을 제공하는 컨트랙트를 리턴한다.
    function getVoteController() internal view returns (IVoteController) {
        return IVoteController(addressStorage.getAddress(VoteraConst.VOTE_CONTROLLER_ID()));
    }

    /// @notice 커먼스버짓을 제안자에게 제공하는 컨트랙트를 리턴한다.
    function getBudgetManager() internal view returns (IBudgetManager) {
        return IBudgetManager(addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID()));
    }

    /// @notice 유권자의 데이타를 관리하는 기능을 제공하는 컨트랙트를 리턴한다.
    function getParticipantManager() internal view returns (IParticipantManager) {
        return IParticipantManager(addressStorage.getAddress(VoteraConst.PARTICIPANT_MANAGER_ID()));
    }

    /// @notice 승인된 제안에 대한 실행에 대한 기능을 제공하는 컨트랙트를 리턴한다.
    function getExecutionManager() internal view returns (IExecutionManager) {
        return IExecutionManager(addressStorage.getAddress(VoteraConst.EXECUTION_MANAGER_ID()));
    }
}
