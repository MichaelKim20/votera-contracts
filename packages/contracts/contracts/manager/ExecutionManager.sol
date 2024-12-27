// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IExecutionManager.sol";
import "../storage/IProposalStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 승인된 제안서의 실행에 필요한 기능을 제공합니다.
contract ExecutionManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IExecutionManager {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    event Executed(bytes32 indexed proposalId, uint256 timestamp);
    event ExecutionFailed(bytes32 indexed proposalId, string reason, uint256 timestamp);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.EXECUTION_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    /// @notice 제안의 유형을 제공한다
    /// @param proposalId 제안아이디
    function getProposalType(bytes32 proposalId) external view override returns (IProposalStorage.ProposalType) {
        return getProposalStorage().getProposal(proposalId).proposalType;
    }

    /// @notice 제안의 진행단계을 제공한다
    /// @param proposalId 제안아이디
    function getProposalPeriod(bytes32 proposalId) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getProposal(proposalId).period;
    }

    /// @notice 제안의 실행상태를 제공한다
    /// @param proposalId 제안아이디
    function getExecutionStates(bytes32 proposalId) external view override returns (IProposalStorage.ExecutionStates) {
        return getProposalStorage().getProposal(proposalId).executionStates;
    }

    /// @notice 제안의 인출금액 제공한다
    /// @param proposalId 제안아이디
    function getWithdrawalAmount(bytes32 proposalId) external view override returns (uint256) {
        return getProposalStorage().getProposal(proposalId).fundAmount;
    }

    /// @notice 인출이 가능한지 확인해 준다
    /// @param proposalId 제안아이디
    function canBeWithdrawn(bytes32 proposalId) external view override returns (bool) {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        if (
            proposal.proposalType == IProposalStorage.ProposalType.FUND &&
            proposal.period == IProposalStorage.ProposalPeriod.EXECUTION &&
            proposal.executionStates == IProposalStorage.ExecutionStates.NONE
        ) {
            return true;
        } else {
            return false;
        }
    }

    /// @notice 투표가 통과되어 실행이 가능한지 확인해 준다
    /// @param proposalId 제안아이디
    function canBeExecute(bytes32 proposalId) external view override returns (bool) {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);

        if (
            proposal.period == IProposalStorage.ProposalPeriod.EXECUTION &&
            proposal.executionStates == IProposalStorage.ExecutionStates.NONE
        ) {
            return true;
        } else {
            return false;
        }
    }

    /// @notice 제안의 통과 후 예정된 실행을 진행한다
    /// @param proposalId 제안아이디
    function execute(bytes32 proposalId) external override whenNotPaused {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "1124");
        require(proposal.period == IProposalStorage.ProposalPeriod.EXECUTION, "1160");
        require(
            proposal.executionStates == IProposalStorage.ExecutionStates.NONE ||
                proposal.executionStates == IProposalStorage.ExecutionStates.IN_PROCESS,
            "1161"
        );

        if (proposal.proposalType == IProposalStorage.ProposalType.FUND) {
            getBudgetManager().withdraw(proposalId, msg.sender);
        } else if (proposal.systemType == IProposalStorage.SystemProposalType.PARAMETER) {
            getParamStorage().changeParams(proposalId);
        }
    }
}
