// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./ICommonsBudget.sol";

import "../component/AddressStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract CommonsBudget is Component, ICommonsBudget {
    event Received(address, uint256);

    receive() external payable {
        emit Received(msg.sender, msg.value);
    }

    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.COMMONS_BUDGET_ID(), address(this));
    }
}
