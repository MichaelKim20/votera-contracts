// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IBudgetManager.sol";

import "../component/AddressStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 커먼스버짓을 관리하고 있는 컨트랙트에서 필요한 기능을 제공합니다.
contract BudgetManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IBudgetManager {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    event Received(address, uint256);
    event Withdrawn(bytes32 indexed proposalId, address indexed proposer, uint256 amount, uint256 timestamp);
    event SentVoteCost(bytes32 indexed proposalId, uint256 amount, uint256 voterCount, uint256 timestamp);
    event BudgetRequested(
        bytes32 indexed proposalId,
        uint256 requestedAmount,
        uint256 currentBalance,
        uint256 timestamp
    );

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.BUDGET_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1209");
        require(newImplementation != address(0), "1210");
    }

    /// @notice 승인된 제안의 요청한 펀딩자금을 인출한다.
    /// 제안자가 ExecutionManager 에서 호출하면 ExecutionManager 가 이함수를 호출한다.
    /// @param proposalId 제안아이디
    /// @param proposer 제안자
    function withdraw(bytes32 proposalId, address proposer) external override onlyExecutionManager whenNotPaused {
        // 1. Checks
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "1205");
        require(proposal.proposalType == IProposalStorage.ProposalType.FUND, "1106");
        require(proposal.period == IProposalStorage.ProposalPeriod.EXECUTION, "1107");
        require(proposal.executionStates == IProposalStorage.ExecutionStates.NONE, "1108");
        require(proposal.proposer == proposer, "1151");

        uint256 amount = proposal.fundAmount;
        if (address(this).balance < amount) {
            uint256 requestAmount = amount - address(this).balance;
            emit BudgetRequested(proposalId, requestAmount, address(this).balance, block.timestamp);
            getIssuedContract().transferBudget(requestAmount);
        }

        // 2. Effects
        getProposalStorage().updateExecutionStates(proposalId);

        // 3. Interactions
        (bool success, ) = payable(proposer).call{ value: amount }("");
        if (!success) {
            getProposalStorage().revertExecutionStates(proposalId);
            revert("1002");
        }

        emit Withdrawn(proposalId, proposer, proposal.fundAmount, block.timestamp);
    }

    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCost(bytes32 proposalId) external override onlyVoteController whenNotPaused {
        // 1. Checks
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        if (proposal.sendVoteCost) return;
        if (proposal.states != IProposalStorage.ProposalStates.OPENED) return;
        if (proposal.assessmentResult != IProposalStorage.AssessmentResult.APPROVED) return;

        IParticipantStorage participantStorage = getParticipantStorage();
        uint256 length = participantStorage.getVoterLength(proposalId);
        IParamStorage.ParamValue memory value = getParamStorage().getVoteCost();
        uint256 totalAmount = (length * value.value) / value.multiple;

        if (address(this).balance < totalAmount) {
            uint256 requestAmount = totalAmount - address(this).balance;
            emit BudgetRequested(proposalId, requestAmount, address(this).balance, block.timestamp);
            getIssuedContract().transferBudget(requestAmount);
        }

        // 2. Effects
        getProposalStorage().updateSendVoteCost(proposalId);

        // 3. Interactions
        for (uint256 idx = 0; idx < length; idx++) {
            address voter = participantStorage.getVoterByIndex(proposalId, idx, SortType.ASC);
            (bool success, ) = payable(voter).call{ value: value.value / value.multiple }("");
            require(success, "1002");
        }

        emit SentVoteCost(proposalId, value.value / value.multiple, length, block.timestamp);
    }
}
