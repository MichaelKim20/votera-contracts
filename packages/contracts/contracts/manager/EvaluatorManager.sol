// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IEvaluatorManager.sol";
import "../storage/IEvaluatorStorage.sol";
import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 제안서의 사전평가 구성원 정보에 필요한 기능을 제공합니다.
contract EvaluatorManager is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IEvaluatorManager {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    event EvaluatorAdded(address indexed participant, uint256 timestamp);
    event EvaluatorRemoved(address indexed participant, uint256 timestamp);
    event BatchUpdate(uint256 count, uint256 timestamp);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.EVALUATOR_MANAGER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    /// @notice 사전평가 구성원인지 체크한다
    /// @param item 지갑주소
    function isMember(address item) external view override returns (bool) {
        return getEvaluatorStorage().isMember(item);
    }

    /// @notice 사전평가 구성원의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getMember(uint256 idx) external view override returns (address) {
        return getEvaluatorStorage().getMember(idx);
    }

    /// @notice 새로운 사전평가 구성원들을 추가한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function addMembers(address[] calldata items) external override onlyOwner whenNotPaused {
        require(items.length > 0, "1111");
        for (uint i = 0; i < items.length; i++) {
            require(items[i] != address(0), "1001");
        }
        getEvaluatorStorage().addMembers(items);
    }

    /// @notice 새로운 사전평가 구성원를 추가한다
    /// @param item 사전평가 구성원의 지갑주소
    function addMember(address item) external override onlyOwner whenNotPaused {
        getEvaluatorStorage().addMember(item);
    }

    /// @notice 기존 사전평가 구성원들을 제거한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function removeMembers(address[] calldata items) external override onlyOwner whenNotPaused {
        getEvaluatorStorage().removeMembers(items);
    }

    /// @notice 기존 사전평가 구성원를 제거한다
    /// @param item 사전평가 구성원의 지갑주소
    function removeMember(address item) external override onlyOwner whenNotPaused {
        require(item != address(0), "1001");
        getEvaluatorStorage().removeMember(item);
    }

    /// @notice 전체 사전평가 구성원의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return getEvaluatorStorage().getLength();
    }

    /// @notice 사전평가 구성원들 중 지정된 범위에 존재하는 사전평가 구성원들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getMemberList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        return getEvaluatorStorage().getMemberList(startIndex, endIndex, sortType);
    }
}
