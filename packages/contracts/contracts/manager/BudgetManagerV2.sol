// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IBudgetManagerV2.sol";
import "./BudgetManager.sol";

/// @notice 커먼스버짓을 관리하고 있는 컨트랙트에서 필요한 기능을 제공합니다.
contract BudgetManagerV2 is BudgetManager, IBudgetManagerV2 {
    // ================ Storage layout V1 ================

    /// @notice 투표비용을 유권자에게 제공한다
    /// @param proposalId 제안아이디
    function sendVoteCostPart(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external override onlyVoteController whenNotPaused {
        // 1. Checks
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        if (proposal.sendVoteCost) return;
        if (proposal.states != IProposalStorage.ProposalStates.OPENED) return;
        if (proposal.assessmentResult != IProposalStorage.AssessmentResult.APPROVED) return;

        IParticipantStorage participantStorage = getParticipantStorage();
        uint256 voterLength = participantStorage.getVoterLength(proposalId);
        IParamStorage.ParamValue memory value = getParamStorage().getVoteCost();

        require(endIndex > startIndex, "1102");
        uint256 last = endIndex <= voterLength ? endIndex : voterLength;
        uint256 transferLength = last - startIndex;
        require(transferLength <= VoteraConst.MAX_PARTICIPANTS, "1251");
        uint256 transferAmount = (transferLength * value.value) / value.multiple;
        if (address(this).balance < transferAmount) {
            uint256 requestAmount = transferAmount - address(this).balance;
            emit BudgetRequested(proposalId, requestAmount, address(this).balance, block.timestamp);
            getIssuedContract().transferBudget(requestAmount);
        }

        // 2. Effects
        if (last == voterLength) getProposalStorage().updateSendVoteCost(proposalId);

        // 3. Interactions
        for (uint idx = startIndex; idx < last; idx++) {
            address voter = participantStorage.getVoterByIndex(proposalId, idx, SortType.ASC);
            (bool success, ) = payable(voter).call{ value: value.value / value.multiple }("");
            require(success, "1002");
        }

        emit SentVoteCost(proposalId, value.value / value.multiple, transferLength, block.timestamp);
    }
}
