// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "@openzeppelin/contracts-upgradeable/security/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/// @notice 컨트랙트들의 주소를 저장하고 공유한다.
contract AddressStorage is
    Initializable,
    PausableUpgradeable,
    AccessControlUpgradeable,
    OwnableUpgradeable,
    UUPSUpgradeable
{
    // Role definitions
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    // 주소가 저장되는 맵핑 자료구조
    mapping(string => address) private addresses;

    /// @notice 주소가 저장될 때 발생하는 이벤트
    event SetAddress(string name, address addr);

    /// @notice 주기화 함수
    function initialize() external initializer {
        __Pausable_init();
        __AccessControl_init();
        __UUPSUpgradeable_init();
        __Ownable_init();

        _setupRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _setupRole(PAUSER_ROLE, msg.sender);
        _setupRole(ADMIN_ROLE, msg.sender);
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }
    
    /// @notice 시스템을 일시 중지한다
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /// @notice 시스템을 재개한다
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /// @notice 주소를 저장한다.
    /// @param name Contract name
    /// @param addr Contract address
    function setAddress(string calldata name, address addr) external {
        require(addr != address(0x0), "1001");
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
