// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";

contract AddressStorage is Ownable {
    mapping(string => address) private addresses;

    function setAddress(string calldata name, address addr) external {
        if (addresses[name] == address(0x0)) {
            addresses[name] = addr;
        }
    }

    function getAddress(string calldata name) external view returns (address) {
        return addresses[name];
    }
}
