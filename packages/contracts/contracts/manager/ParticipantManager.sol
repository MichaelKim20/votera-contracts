// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParticipantManager.sol";
import "../storage/IParticipantStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 제안서의 유권자 정보에 필요한 기능을 제공합니다.
contract ParticipantManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IParticipantManager {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    event ParticipantAdded(address indexed participant, uint256 timestamp);
    event ParticipantRemoved(address indexed participant, uint256 timestamp);
    event BatchUpdate(uint256 count, uint256 timestamp);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARTICIPANT_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getParticipant(uint256 idx) external view override returns (IParticipantStorage.ParticipantData memory) {
        return getParticipantStorage().getParticipant(idx);
    }

    /// @notice 새로운 유권자들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addParticipants(
        IParticipantStorage.ParticipantData[] calldata items
    ) external override onlyOwner whenNotPaused {
        require(items.length > 0, "Empty participant list");
        for (uint i = 0; i < items.length; i++) {
            require(items[i].voter != address(0), "Invalid wallet address");
            require(items[i].validatorKey.length > 0, "Invalid validator key");
        }
        getParticipantStorage().addParticipants(items);
    }

    /// @notice 새로운 유권자를 추가한다
    /// @param item 유권자의 지갑주소
    function addParticipant(
        IParticipantStorage.ParticipantData calldata item
    ) external override onlyOwner whenNotPaused {
        getParticipantStorage().addParticipant(item);
    }

    /// @notice 기존 유권자들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeParticipants(address[] calldata items) external override onlyOwner whenNotPaused {
        getParticipantStorage().removeParticipants(items);
    }

    /// @notice 기존 유권자를 제거한다
    /// @param item 유권자의 지갑주소
    function removeParticipant(address item) external override onlyOwner whenNotPaused {
        require(item != address(0), "Invalid address");
        getParticipantStorage().removeParticipant(item);
    }

    /// @notice 전체 유권자의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return getParticipantStorage().getLength();
    }

    /// @notice 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getParticipantList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (IParticipantStorage.ParticipantData[] memory) {
        return getParticipantStorage().getParticipantList(startIndex, endIndex, sortType);
    }

    /// @notice 검증자 키에 대응하는 지갑주소를 리턴한다
    /// @param validatorKey 검증자의 키
    function voterOf(bytes calldata validatorKey) external view override returns (address) {
        return getParticipantStorage().voterOf(validatorKey);
    }

    /// @notice 지갑주소에 대응하는 검증자키를 리턴한다
    /// @param voter 지갑주소
    function validatorKeyOf(address voter) external view override returns (bytes memory) {
        return getParticipantStorage().validatorKeyOf(voter);
    }
}
