// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IEvaluatorStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 사전평가 구성원에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract EvaluatorStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IEvaluatorStorage {
    // ================ Storage layout V1 ================
    /// @dev 참여자 정보 배열
    address[] private _members;

    /// @dev 성원 주소에 대한 인덱스 매핑
    mapping(address => uint256) private _indexes;

    /// @dev 제안별 참여자 패키지
    mapping(bytes32 => MemberPackage) private _memberPackage;

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[45] private __gap;

    struct MemberPackage {
        bytes32 proposalId;
        address[] members;
        mapping(address => bool) exists;
    }

    event AddedMember(address member);
    event RemovedMember(address member);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");

        __UUPSUpgradeable_init();
        __Ownable_init_unchained();

        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.EVALUATOR_STORAGE_ID(), address(this));
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1209");
        require(newImplementation != address(0), "1210");
    }

    /// @notice 사전평가 구성원인지 체크한다
    /// @param item 지갑주소
    function isMember(address item) external view override returns (bool) {
        uint256 idx = _indexes[item];
        if (idx >= _members.length || _members[idx] != item) {
            return false;
        } else {
            return true;
        }
    }

    /// @notice 사전평가 구성원의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getMember(uint256 idx) external view override returns (address) {
        require(idx < _members.length, "1102");
        return _members[idx];
    }

    /// @notice 새로운 사전평가 구성원들을 추가한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function addMembers(address[] calldata items) external override onlyEvaluatorManager {
        require(items.length <= VoteraConst.MAX_ITEMS, "1251");
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx] != address(0x0)) _addMember(items[idx]);
        }
    }

    /// @notice 새로운 사전평가 구성원를 추가한다
    /// @param item 사전평가 구성원의 지갑주소
    function addMember(address item) external override onlyEvaluatorManager {
        require(item != address(0x0), "1105");
        _addMember(item);
    }

    function _addMember(address item) internal {
        uint256 idx = _indexes[item];
        require(idx >= _members.length || _members[idx] != item, "1207");

        _members.push(item);
        _indexes[item] = _members.length - 1;

        emit AddedMember(item);
    }

    /// @notice 기존 사전평가 구성원들을 제거한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function removeMembers(address[] calldata items) external override onlyEvaluatorManager {
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx] != address(0x0)) _removeMember(items[idx]);
        }
    }

    /// @notice 기존 사전평가 구성원를 제거한다
    /// @param item 사전평가 구성원의 지갑주소
    function removeMember(address item) external override onlyEvaluatorManager {
        require(item != address(0x0), "1105");
        _removeMember(item);
    }

    function _removeMember(address item) internal {
        uint256 idx = _indexes[item];
        require(idx < _members.length && _members[idx] == item, "1208");

        uint256 lastIdx = _members.length - 1;
        address lastMember = _members[lastIdx];

        // Update arrays and indexes
        if (idx != lastIdx) {
            _members[idx] = lastMember;
            _indexes[lastMember] = idx;
        }
        _members.pop();
        delete _indexes[item];

        emit RemovedMember(item);
    }

    /// @notice 전체 사전평가 구성원의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return _members.length;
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
        require(endIndex >= startIndex, "1102");
        require(endIndex - startIndex <= VoteraConst.MAX_PAGE_SIZE, "1102");

        uint256 length = _members.length;
        uint256 first = (startIndex <= length - 1) ? startIndex : length;
        uint256 last = (endIndex <= length) ? endIndex : length;

        address[] memory res = new address[](last - first);

        // 메모리 접근 최적화
        if (sortType == SortType.ASC) {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _members[first + i];
            }
        } else {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _members[length - 1 - (first + i)];
            }
        }
        return res;
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_memberPackage[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    /// @notice 제안에 대한 사전평가 구성원정보를 생성한다
    /// @param proposalId 제안아이디
    function createEvaluator(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_memberPackage[proposalId].proposalId == bytes32(0x00), "1104");

        MemberPackage storage package = _memberPackage[proposalId];
        package.proposalId = proposalId;
        package.members = new address[](_members.length);
        for (uint i = 0; i < _members.length; i++) {
            package.members[i] = _members[i];
            package.exists[_members[i]] = true;
        }
    }

    /// @notice 인덱스에 해당하는 사전평가 구성원의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view override returns (address) {
        require(_memberPackage[proposalId].proposalId == proposalId, "1101");
        require(idx < _memberPackage[proposalId].members.length, "1102");
        return
            _memberPackage[proposalId].members[
                sortType == SortType.ASC ? idx : _memberPackage[proposalId].members.length - idx - 1
            ];
    }

    /// @notice 전체 사전평가 구성원들 중 지정된 범위에 존재하는 사전평가 구성원들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        require(_memberPackage[proposalId].proposalId == proposalId, "1101");
        require(endIndex >= startIndex, "1102");
        require(endIndex - startIndex <= VoteraConst.MAX_PAGE_SIZE, "1102");

        uint256 length = _memberPackage[proposalId].members.length;
        uint256 first = (startIndex <= length - 1) ? startIndex : length;
        uint256 last = (endIndex <= length) ? endIndex : length;

        address[] memory res = new address[](last - first);

        // 메모리 접근 최적화
        if (sortType == SortType.ASC) {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _memberPackage[proposalId].members[first + i];
            }
        } else {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _memberPackage[proposalId].members[length - 1 - (first + i)];
            }
        }
        return res;
    }

    /// @notice 전체 사전평가 구성원들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getEvaluatorLength(bytes32 proposalId) external view override returns (uint256) {
        require(_memberPackage[proposalId].proposalId == proposalId, "1101");
        return _memberPackage[proposalId].members.length;
    }

    /// @notice 사전평가 구성원인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 사전평가 구성원이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isEvaluator(bytes32 proposalId, address item) external view override returns (bool) {
        require(_memberPackage[proposalId].proposalId == proposalId, "1101");
        return _memberPackage[proposalId].exists[item];
    }
}
