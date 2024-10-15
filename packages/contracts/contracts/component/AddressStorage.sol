// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

/// @notice 컨트랙트들의 주소를 저장하고 공유한다.
contract AddressStorage {
    // 주소가 저장되는 맵핑 자료구조
    mapping(string => address) private addresses;

    /// @notice 주소가 저장될 때 발생하는 이벤트
    event SetAddress(string name, address addr);

    /// @notice 주소를 저장한다.
    /// @param name Contract name
    /// @param addr Contract address
    function setAddress(string calldata name, address addr) external {
        if (addresses[name] == address(0x0)) {
            addresses[name] = addr;

            emit SetAddress(name, addr);
        }
    }

    /// @notice 컨트랙트의 주소를 리턴한다.
    /// @param name Contract name
    function getAddress(string calldata name) external view returns (address) {
        return addresses[name];
    }
}
