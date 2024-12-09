// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.16;

import "bosagora-deposit-contract/contracts/DepositContract.sol";

contract TestDepositContract is AgoraDepositContract {
    function addValidatorInfo(address voter, bytes calldata key) external {
        voterOf[key] = voter;
    }
}
