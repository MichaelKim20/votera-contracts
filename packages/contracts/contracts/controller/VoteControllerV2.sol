// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IVoteControllerV2.sol";
import "./VoteController.sol";

import "../lib/VoteraConst.sol";

import "../manager/IBudgetManagerV2.sol";

/// @notice 투표에 대한 프론트엔드에서 필요한 기능을 제공한다.
contract VoteControllerV2 is VoteController, IVoteControllerV2 {
    function sendVoteCostPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external override {
        address managerAddress = addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID());
        require(managerAddress != address(0), "2010");
        IBudgetManagerV2(managerAddress).sendVoteCostPart(proposalId, startIndex, endIndex);
    }
}
