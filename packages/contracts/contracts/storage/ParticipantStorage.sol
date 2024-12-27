// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParticipantStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 유권자에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract ParticipantStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IParticipantStorage {
    uint256 public constant MAX_PARTICIPANTS = 30;
    uint256 public constant MAX_PAGE_SIZE = 100; // 한 번에 조회할 수 있는 최대 항목 수

    ParticipantData[] private _participants;
    mapping(address => uint256) private _indexes;

    mapping(address => bytes) private _toValidatorKeys;
    mapping(bytes => address) private _toVoter;

    event AddedParticipant(address voter, bytes validatorKey);
    event RemovedParticipant(address voter);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");

        __UUPSUpgradeable_init();
        __Ownable_init_unchained();

        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARTICIPANT_STORAGE_ID(), address(this));
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    function voterOf(bytes calldata validatorKey) external view override returns (address) {
        return _toVoter[validatorKey];
    }

    function validatorKeyOf(address voter) external view override returns (bytes memory) {
        return _toValidatorKeys[voter];
    }

    function isParticipant(address voter) external view override returns (bool) {
        uint256 idx = _indexes[voter];
        if (idx >= _participants.length || _participants[idx].voter != voter) {
            return false;
        } else {
            return true;
        }
    }

    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getParticipant(uint256 idx) external view override returns (ParticipantData memory) {
        require(idx < _participants.length, "1102");
        return _participants[idx];
    }

    /// @notice 새로운 유권자들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addParticipants(ParticipantData[] calldata items) external override onlyParticipantManager {
        require(items.length <= MAX_PARTICIPANTS, "1133");
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx].voter != address(0x0)) _addParticipant(items[idx]);
        }
    }

    /// @notice 새로운 유권자를 추가한다
    /// @param item 유권자의 지갑주소
    function addParticipant(ParticipantData calldata item) external override onlyParticipantManager {
        require(item.voter != address(0x0), "1105");
        _addParticipant(item);
    }

    function _addParticipant(ParticipantData calldata item) internal {
        uint256 idx = _indexes[item.voter];
        require(idx >= _participants.length || _participants[idx].voter != item.voter, "1126");

        require(item.validatorKey.length > 0, "1134");
        require(item.validatorKey.length <= 100, "1135");

        _participants.push(item);
        _indexes[item.voter] = _participants.length - 1;
        _toValidatorKeys[item.voter] = item.validatorKey;
        _toVoter[item.validatorKey] = item.voter;

        emit AddedParticipant(item.voter, item.validatorKey);
    }

    /// @notice 기존 유권자들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeParticipants(address[] calldata items) external override onlyParticipantManager {
        for (uint256 idx = 0; idx < items.length; idx++) {
            if (items[idx] != address(0x0)) _removeParticipant(items[idx]);
        }
    }

    /// @notice 기존 유권자를 제거한다
    /// @param item 유권자의 지갑주소
    function removeParticipant(address item) external override onlyParticipantManager {
        require(item != address(0x0), "1105");
        _removeParticipant(item);
    }

    function _removeParticipant(address item) internal {
        uint256 idx = _indexes[item];
        require(idx < _participants.length && _participants[idx].voter == item, "1127");

        uint256 lastIdx = _participants.length - 1;
        ParticipantData memory lastParticipant = _participants[lastIdx];

        // Clear mappings first
        bytes memory validatorKey = _toValidatorKeys[item];
        delete _toValidatorKeys[item];
        delete _toVoter[validatorKey];

        // Update arrays and indexes
        if (idx != lastIdx) {
            _participants[idx] = lastParticipant;
            _indexes[lastParticipant.voter] = idx;
        }
        _participants.pop();
        delete _indexes[item];

        emit RemovedParticipant(item);
    }

    /// @notice 전체 유권자의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return _participants.length;
    }

    /// @notice 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getParticipantList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (ParticipantData[] memory) {
        require(endIndex >= startIndex, "1102");
        require(endIndex - startIndex <= MAX_PAGE_SIZE, "1102");

        uint256 length = _participants.length;
        uint256 first = (startIndex <= length - 1) ? startIndex : length;
        uint256 last = (endIndex <= length) ? endIndex : length;

        ParticipantData[] memory res = new ParticipantData[](last - first);

        // 메모리 접근 최적화
        if (sortType == SortType.ASC) {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _participants[first + i];
            }
        } else {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _participants[length - 1 - (first + i)];
            }
        }
        return res;
    }

    struct ParticipantPackage {
        bytes32 proposalId;
        address[] participants;
        mapping(address => bool) exists;
    }
    mapping(bytes32 => ParticipantPackage) private _participantPackages;

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_participantPackages[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    /// @notice 제안에 대한 유권자정보를 생성한다
    /// @param proposalId 제안아이디
    function createParticipant(bytes32 proposalId) external override onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_participantPackages[proposalId].proposalId == bytes32(0x00), "1104");

        ParticipantPackage storage package = _participantPackages[proposalId];
        package.proposalId = proposalId;
        package.participants = new address[](_participants.length);
        for (uint i = 0; i < _participants.length; i++) {
            package.participants[i] = _participants[i].voter;
            package.exists[_participants[i].voter] = true;
        }
    }

    /// @notice 인덱스에 해당하는 유권자의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view override returns (address) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        require(idx < _participantPackages[proposalId].participants.length, "1102");
        return
            _participantPackages[proposalId].participants[
                sortType == SortType.ASC ? idx : _participantPackages[proposalId].participants.length - idx - 1
            ];
    }

    /// @notice 전체 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view override returns (address[] memory) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        require(endIndex >= startIndex, "1102");
        require(endIndex - startIndex <= MAX_PAGE_SIZE, "1102");

        uint256 length = _participantPackages[proposalId].participants.length;
        uint256 first = (startIndex <= length - 1) ? startIndex : length;
        uint256 last = (endIndex <= length) ? endIndex : length;

        address[] memory res = new address[](last - first);

        // 메모리 접근 최적화
        if (sortType == SortType.ASC) {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _participantPackages[proposalId].participants[first + i];
            }
        } else {
            for (uint256 i = 0; i < last - first; i++) {
                res[i] = _participantPackages[proposalId].participants[length - 1 - (first + i)];
            }
        }
        return res;
    }

    /// @notice 전체 유권자들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getVoterLength(bytes32 proposalId) external view override returns (uint256) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        return _participantPackages[proposalId].participants.length;
    }

    /// @notice 유권자인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 유권자이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isVoter(bytes32 proposalId, address item) external view override returns (bool) {
        require(_participantPackages[proposalId].proposalId == proposalId, "1101");
        return _participantPackages[proposalId].exists[item];
    }

    uint256 public constant REQUIRED_SIGNATURES = 3;
    mapping(address => bool) public isAdmin;
    mapping(bytes32 => mapping(address => bool)) private upgradeSignatures;
    uint256 private upgradeSignatureCount;
    address public pendingImplementation;
    uint256 public upgradeTimelock;

    function addAdmin(address admin) external onlyOwner {
        require(admin != address(0), "1001");
        isAdmin[admin] = true;
    }

    function removeAdmin(address admin) external onlyOwner {
        require(admin != address(0), "1001");
        isAdmin[admin] = false;
    }

    function proposeUpgrade(address newImplementation) external {
        require(isAdmin[msg.sender], "1128");
        require(newImplementation != address(0), "1001");

        pendingImplementation = newImplementation;
        upgradeTimelock = block.timestamp + 2 days;

        // 서명 초기화
        bytes32 upgradeHash = keccak256(abi.encodePacked(newImplementation));
        upgradeSignatures[upgradeHash][msg.sender] = true;
        upgradeSignatureCount = 1;
    }

    function signUpgrade(address implementation) external {
        require(isAdmin[msg.sender], "1128");
        require(implementation == pendingImplementation, "1129");

        bytes32 upgradeHash = keccak256(abi.encodePacked(implementation));
        require(!upgradeSignatures[upgradeHash][msg.sender], "1130");

        upgradeSignatures[upgradeHash][msg.sender] = true;
        upgradeSignatureCount++;
    }
}
