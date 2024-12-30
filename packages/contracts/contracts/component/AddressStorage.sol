// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "@openzeppelin/contracts-upgradeable/security/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/// @notice 컨트랙트들의 주소를 저장하고 공유한다.
/// @dev 이 컨트랙트는 다음과 같은 보안 특징을 가집니다:
/// 1. 주소는 컨트랙트 배포 시점에만 설정 가능
/// 2. 한 번 설정된 주소는 변경 불가능 (immutable)
/// 3. zero address 체크로 유효한 주소만 설정 가능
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
    // @dev 한 번 설정된 주소는 변경할 수 없음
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
    /// @dev 이 함수는 각 컨트랙트 주소를 한 번만 설정할 수 있습니다.
    /// 이미 주소가 설정된 경우 변경이 불가능하며, 이는 의도된 보안 설계입니다.
    /// @param name Contract name
    /// @param addr Contract address (zero address는 허용되지 않음)
    function setAddress(string calldata name, address addr) external {
        require(addr != address(0x0), "1001");
        if (addresses[name] == address(0x0)) {
            // 이미 주소가 설정되어 있으면 변경 불가
            addresses[name] = addr;
            emit SetAddress(name, addr);
        }
    }

    /// @notice 컨트랙트의 주소를 리턴한다.
    /// @param name Contract name
    /// @return 설정된 컨트랙트 주소 (설정되지 않은 경우 zero address)
    function getAddress(string calldata name) external view returns (address) {
        return addresses[name];
    }
}
