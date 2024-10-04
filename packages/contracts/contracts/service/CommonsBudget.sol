// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ICommonsBudget.sol";

contract CommonsBudget is ICommonsBudget {
    event Received(address, uint256);

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    constructor() {}
}
