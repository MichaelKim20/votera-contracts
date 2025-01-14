// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IProposalStorage.sol";

import "../component/Component.sol";
import "../controller/IAssessmentController.sol";
import "../controller/IReceptionController.sol";
import "../controller/IVoteController.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 제안서에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract ProposalStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IProposalStorage {
    // ================ Storage layout V1 ================
    /// @dev 제안 ID 목록
    bytes32[] private _keys;

    /// @dev 제안 데이터 매핑
    mapping(bytes32 => ProposalData) private _proposals;

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[48] private __gap;

    uint256 private minAssessmentDays;
    uint256 private maxAssessmentDays;
    uint256 private minVoteDays;
    uint256 private maxVoteDays;
    uint256 private units;

    event UpdatedProposalStates(
        bytes32 indexed proposalId,
        address indexed triggeredBy,
        ProposalStates oldState,
        ProposalStates newState,
        uint256 timestamp
    );

    event UpdatedProposalPeriod(
        bytes32 indexed proposalId,
        address indexed triggeredBy,
        ProposalPeriod oldPeriod,
        ProposalPeriod newPeriod,
        uint256 timestamp
    );

    event UpdatedExecutionStates(
        bytes32 indexed proposalId,
        address indexed triggeredBy,
        ExecutionStates oldState,
        ExecutionStates newState,
        uint256 timestamp
    );

    event UpdatedSendVoteCode(bytes32 indexed proposalId, bool value);
    event ExecutionReverted(bytes32 indexed proposalId);
    event ProposalCreated(
        bytes32 indexed proposalId,
        address indexed proposer,
        ProposalType proposalType,
        uint256 fundAmount,
        uint256 timestamp
    );

    struct LimitOfDays {
        uint256 minAssessmentDays;
        uint256 maxAssessmentDays;
        uint256 minVoteDays;
        uint256 maxVoteDays;
        uint256 units;
    }

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr, LimitOfDays memory limit) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PROPOSAL_STORAGE_ID(), address(this));

        minAssessmentDays = limit.minAssessmentDays;
        maxAssessmentDays = limit.maxAssessmentDays;
        minVoteDays = limit.minVoteDays;
        maxVoteDays = limit.maxVoteDays;
        units = limit.units;

        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    modifier onlyExecutable() {
        address budgetManager = addressStorage.getAddress(VoteraConst.BUDGET_MANAGER_ID());
        address paramStorage = addressStorage.getAddress(VoteraConst.PARAM_STORAGE_ID());

        require(budgetManager != address(0) && paramStorage != address(0), "1122");
        require(msg.sender == budgetManager || msg.sender == paramStorage, "1071");
        _;
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        if (_proposals[proposalId].proposalId == bytes32(0x00)) return true;
        else return false;
    }

    /// @notice 제안을 생성한다
    /// @param data 제안 생성 정보
    function createProposal(ProposalCreateData calldata data) external override onlyReceptionController {
        require(data.proposalId != bytes32(0x0), "1103");
        require(data.proposer != address(0x0), "1110");
        require(_proposals[data.proposalId].proposalId == bytes32(0x00), "1104");
        require(data.proposalType == ProposalType.FUND || data.proposalType == ProposalType.SYSTEM, "1111");
        if (data.proposalType == ProposalType.FUND)
            require(data.assessmentPeriod >= minAssessmentDays && data.assessmentPeriod <= maxAssessmentDays, "1117");
        require(data.votePeriod >= minVoteDays && data.votePeriod <= maxVoteDays, "1118");
        require(bytes(data.title).length > 0 && bytes(data.title).length <= VoteraConst.MAX_TITLE_LENGTH, "1119");
        require(bytes(data.description).length <= VoteraConst.MAX_DESCRIPTION_LENGTH, "1120");
        require(data.params.length <= VoteraConst.MAX_PARAMS_LENGTH, "1121");

        ProposalData storage proposal = _proposals[data.proposalId];
        // 초기 상태 설정
        ProposalStates initialState = ProposalStates.OPENED;
        ProposalPeriod initialPeriod = data.proposalType == ProposalType.FUND
            ? ProposalPeriod.ASSESSMENT
            : ProposalPeriod.VOTE;

        // 기본 정보 설정
        proposal.proposalType = data.proposalType;
        proposal.title = data.title;
        proposal.description = data.description;
        proposal.proposer = data.proposer;
        proposal.proposalId = data.proposalId;
        proposal.documentId = data.documentId;
        proposal.sendVoteCost = false;

        proposal.systemType = data.systemType;
        for (uint256 idx = 0; idx < data.params.length; idx++) {
            proposal.params.push(data.params[idx]);
        }

        if (data.proposalType == ProposalType.FUND) {
            proposal.beginAssess = block.timestamp;
            proposal.endAssess = block.timestamp + units * data.assessmentPeriod;
            proposal.beginVote = proposal.endAssess;
            proposal.endVote = proposal.beginVote + units * data.votePeriod;
            proposal.fundAmount = data.fundAmount;
        } else {
            proposal.assessmentResult = AssessmentResult.APPROVED;
            proposal.beginAssess = 0;
            proposal.endAssess = 0;
            proposal.beginVote = block.timestamp;
            proposal.endVote = proposal.beginVote + units * data.votePeriod;
            proposal.fundAmount = 0;
        }

        _keys.push(data.proposalId);

        // 상태 업데이트와 이벤트 발생을 원자적으로 처리
        _updateProposalState(
            data.proposalId,
            initialState,
            initialPeriod,
            ExecutionStates.NONE // 초기 실��� 상태
        );

        // 외부 호출은 상태 변경 후에 수행 (CEI 패턴)
        if (data.proposalType == ProposalType.SYSTEM) {
            getBudgetManager().sendVoteCost(proposal.proposalId);
        }

        emit ProposalCreated(data.proposalId, data.proposer, data.proposalType, data.fundAmount, block.timestamp);
    }

    /// @notice 제안아이디에 해당하는 제안정보를 제공한다
    /// @param proposalId 제안아이디
    function getProposal(bytes32 proposalId) external view override returns (ProposalData memory) {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        return _proposals[proposalId];
    }

    /// @notice 제안 인덱스에 해당하는 제안정보를 제공한다
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getProposalByIndex(
        uint256 idx,
        IComponent.SortType sortType
    ) external view override returns (ProposalData memory) {
        require(idx < _keys.length, "1102");
        return _proposals[sortType == SortType.ASC ? _keys[idx] : _keys[_keys.length - idx - 1]];
    }

    /// @notice 모든 제안정보들 중 요청한 범위에 존재하는 제안정보들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (ProposalData[] memory) {
        uint256 length = _keys.length;
        uint256 first;
        uint256 last;
        if (startIndex <= endIndex) {
            first = (startIndex <= length - 1) ? startIndex : length;
            last = (endIndex <= length) ? endIndex : length;
        } else {
            first = (endIndex <= length - 1) ? endIndex : length;
            last = (startIndex <= length) ? startIndex : length;
        }
        require(last - first <= VoteraConst.MAX_PAGE_SIZE, "1106");

        ProposalData[] memory res = new ProposalData[](last - first);
        for (uint256 idx = first; idx < last; idx++) {
            bytes32 proposalId = _keys[sortType == SortType.ASC ? idx : _keys.length - idx - 1];
            res[idx - first] = _proposals[proposalId];
        }
        return res;
    }

    /// @notice 모든 제안정보들의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return _keys.length;
    }

    /// @notice 제안의 상태를 제공한다
    /// @param proposalId 제안아이디
    function getStates(bytes32 proposalId) external view override returns (ProposalStates) {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        return (_proposals[proposalId].states);
    }

    /// @notice 제안의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriod(bytes32 proposalId) external view override returns (ProposalPeriod) {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        return (_proposals[proposalId].period);
    }

    /// @notice 제안이 기간이 전환된 후의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriodToTransition(bytes32 proposalId) external view override returns (ProposalPeriod) {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        ProposalData storage proposal = _proposals[proposalId];
        ProposalPeriod period = proposal.period;
        if (period == ProposalPeriod.ASSESSMENT) {
            if (proposal.endAssess < block.timestamp) {
                period = ProposalPeriod.VOTE;
            }
        }
        if (period == ProposalPeriod.VOTE) {
            if (proposal.endVote < block.timestamp) {
                period = ProposalPeriod.EXECUTION;
            }
        }
        if (period == ProposalPeriod.EXECUTION) {
            if (proposal.executionStates == ExecutionStates.FINISHED) {
                period = ProposalPeriod.FINISHED;
            }
        }

        return (period);
    }

    /// @notice 제안의 다음단계로의 진입을 체크한다
    /// @param proposalId 제안아이디
    function transition(bytes32 proposalId) external override onlyController {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        if (_proposals[proposalId].states != ProposalStates.OPENED) return;

        ProposalData storage proposal = _proposals[proposalId];

        // ASSESSMENT 단계
        if ((proposal.states == ProposalStates.OPENED) && (proposal.period == ProposalPeriod.ASSESSMENT)) {
            if (proposal.endAssess < block.timestamp) {
                // 1. 외부 상태 조회 전 현재 상태 저장
                ProposalStates currentState = proposal.states;
                ProposalPeriod currentPeriod = proposal.period;

                try getAssessmentStorage().getAssessmentResult(proposalId) returns (AssessmentResult result) {
                    proposal.assessmentResult = result;

                    if (result == AssessmentResult.APPROVED) {
                        _updateProposalState(
                            proposalId,
                            proposal.states,
                            ProposalPeriod.VOTE,
                            proposal.executionStates
                        );

                        try getBudgetManager().sendVoteCost(proposal.proposalId) {
                            // 성공
                        } catch {
                            _updateProposalState(
                                proposalId,
                                ProposalStates.CLOSED,
                                proposal.period,
                                proposal.executionStates
                            );
                            revert("1150");
                        }
                    } else {
                        _updateProposalState(
                            proposalId,
                            ProposalStates.CLOSED,
                            proposal.period,
                            proposal.executionStates
                        );
                    }
                } catch {
                    // 2. 외부 호출 실패시 원래 상태로 복원
                    _updateProposalState(proposalId, currentState, currentPeriod, proposal.executionStates);
                    revert("1170"); // Assessment result query failed
                }
            }
        }

        // VOTE 단계
        if ((proposal.states == ProposalStates.OPENED) && (proposal.period == ProposalPeriod.VOTE)) {
            if (proposal.endVote < block.timestamp) {
                ProposalStates currentState = proposal.states;
                ProposalPeriod currentPeriod = proposal.period;

                try getVoteStorage().getVoteResult(proposalId) returns (VoteResult result) {
                    proposal.voteResult = result;

                    if (result == VoteResult.APPROVED) {
                        _updateProposalState(
                            proposalId,
                            proposal.states,
                            ProposalPeriod.EXECUTION,
                            proposal.executionStates
                        );
                    } else {
                        _updateProposalState(
                            proposalId,
                            ProposalStates.CLOSED,
                            proposal.period,
                            proposal.executionStates
                        );
                    }
                } catch {
                    _updateProposalState(proposalId, currentState, currentPeriod, proposal.executionStates);
                    revert("1171"); // Vote result query failed
                }
            }
        }

        // EXECUTION 단계
        if ((proposal.states == ProposalStates.OPENED) && (proposal.period == ProposalPeriod.EXECUTION)) {
            if (proposal.executionStates == ExecutionStates.NONE) {
                if (proposal.proposalType == ProposalType.SYSTEM) {
                    if (proposal.systemType == SystemProposalType.PARAMETER) {
                        // 1. 먼저 상태 변경
                        _updateProposalState(proposalId, proposal.states, proposal.period, ExecutionStates.IN_PROCESS);

                        // 2. 그 다음 외부 호출
                        getExecutionManager().execute(proposalId);
                    } else {
                        _updateExecutionStates(proposalId);
                    }
                }
            } else if (proposal.executionStates == ExecutionStates.IN_PROCESS) {
                //
            } else if (proposal.executionStates == ExecutionStates.FINISHED) {
                _updateProposalState(proposalId, proposal.states, ProposalPeriod.FINISHED, proposal.executionStates);
            }
        }
    }

    /// @notice 제안승인 후 예정된 실행이 이미 실행되었음을 기록한다
    /// @param proposalId 제안아이디
    function updateExecutionStates(bytes32 proposalId) external override onlyExecutable {
        _updateExecutionStates(proposalId);
    }

    /// @notice 유권자에게 제공하는 투표비용이 지불되었음을 기록한다
    /// @param proposalId 제안아이디
    function updateSendVoteCost(bytes32 proposalId) external override onlyBudgetManager {
        _updateSendVoteCost(proposalId);
    }

    /// @notice 제안의 상태를 원자적으로 업데이트한다
    /// @param proposalId 제안아이디
    /// @param executionStates 실행 상태
    /// @param states 제안 상태
    /// @param period 제안 기간
    /// @dev 이벤트 발생 순서:
    /// 1. UpdatedProposalStates
    /// 2. UpdatedProposalPeriod
    /// 3. UpdatedExecutionStates
    function _updateProposalState(
        bytes32 proposalId,
        ProposalStates states,
        ProposalPeriod period,
        ExecutionStates executionStates
    ) private {
        ProposalData storage proposal = _proposals[proposalId];

        // 상태 전이 유효성 검증
        require(_isValidProposalStateTransition(proposal.states, states), "1162");
        require(_isValidProposalPeriodTransition(proposal.period, period), "1160");
        require(_isValidExecutionStateTransition(proposal.executionStates, executionStates), "1161");

        // 모든 상태 변경을 하나의 원자적 작업으로 처리
        bool hasChanges = false;

        // 상태 변경 임시 저장
        ProposalStates oldStates = proposal.states;
        ProposalPeriod oldPeriod = proposal.period;
        ExecutionStates oldExecutionStates = proposal.executionStates;

        // 모든 상태 변경을 한번에 수행
        if (proposal.states != states) {
            proposal.states = states;
            hasChanges = true;
        }

        if (proposal.period != period) {
            proposal.period = period;
            hasChanges = true;
        }

        if (proposal.executionStates != executionStates) {
            proposal.executionStates = executionStates;
            hasChanges = true;
        }

        // 상태가 변경된 경우에만 이벤트 발생
        if (hasChanges) {
            if (oldStates != proposal.states) {
                emit UpdatedProposalStates(proposalId, _msgSender(), oldStates, proposal.states, block.timestamp);
            }
            if (oldPeriod != proposal.period) {
                emit UpdatedProposalPeriod(proposalId, _msgSender(), oldPeriod, proposal.period, block.timestamp);
            }
            if (oldExecutionStates != proposal.executionStates) {
                emit UpdatedExecutionStates(
                    proposalId,
                    _msgSender(),
                    oldExecutionStates,
                    proposal.executionStates,
                    block.timestamp
                );
            }
        }
    }

    function _isValidProposalPeriodTransition(ProposalPeriod current, ProposalPeriod next) private pure returns (bool) {
        if (current == ProposalPeriod.NONE) {
            return next == ProposalPeriod.NONE || next == ProposalPeriod.ASSESSMENT || next == ProposalPeriod.VOTE;
        }
        if (current == ProposalPeriod.ASSESSMENT) {
            return next == ProposalPeriod.ASSESSMENT || next == ProposalPeriod.VOTE || next == ProposalPeriod.FINISHED;
        }
        if (current == ProposalPeriod.VOTE) {
            return next == ProposalPeriod.VOTE || next == ProposalPeriod.EXECUTION || next == ProposalPeriod.FINISHED;
        }
        if (current == ProposalPeriod.EXECUTION) {
            return next == ProposalPeriod.EXECUTION || next == ProposalPeriod.FINISHED;
        }
        return current == next;
    }

    function _isValidExecutionStateTransition(
        ExecutionStates current,
        ExecutionStates next
    ) private pure returns (bool) {
        if (current == ExecutionStates.NONE) {
            return
                next == ExecutionStates.NONE || next == ExecutionStates.IN_PROCESS || next == ExecutionStates.FINISHED;
        }
        if (current == ExecutionStates.IN_PROCESS) {
            return next == ExecutionStates.IN_PROCESS || next == ExecutionStates.FINISHED;
        }
        return current == next;
    }

    function _isValidProposalStateTransition(ProposalStates current, ProposalStates next) private pure returns (bool) {
        if (current == ProposalStates.NONE) {
            return next == ProposalStates.OPENED || next == ProposalStates.CLOSED;
        }
        if (current == ProposalStates.OPENED) {
            return next == ProposalStates.OPENED || next == ProposalStates.CLOSED;
        }
        return current == next;
    }

    function _updateExecutionStates(bytes32 proposalId) internal {
        require(_proposals[proposalId].proposalId == proposalId, "1101");

        ProposalData storage proposal = _proposals[proposalId];

        // 모든 조건을 한번에 검증
        require(
            proposal.states == ProposalStates.OPENED &&
                (proposal.executionStates == ExecutionStates.NONE ||
                    proposal.executionStates == ExecutionStates.IN_PROCESS),
            "1108"
        );

        _updateProposalState(proposalId, ProposalStates.CLOSED, ProposalPeriod.FINISHED, ExecutionStates.FINISHED);
    }

    function _updateSendVoteCost(bytes32 proposalId) internal {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        if (_proposals[proposalId].states != ProposalStates.OPENED) return;

        ProposalData storage proposal = _proposals[proposalId];

        // 현재 상태 저장
        bool oldSendVoteCost = proposal.sendVoteCost;

        // 상태 변경
        proposal.sendVoteCost = true;

        // 상태가 변경된 경우에만 이벤트 발생
        if (oldSendVoteCost != proposal.sendVoteCost) {
            emit UpdatedSendVoteCode(proposalId, true);
        }
    }

    /// @notice 제안의 실행을 롤백한다
    /// @param proposalId 제안아이디
    function revertExecutionStates(bytes32 proposalId) external override onlyExecutionManager {
        require(_proposals[proposalId].proposalId == proposalId, "1101");
        require(_proposals[proposalId].executionStates == IProposalStorage.ExecutionStates.IN_PROCESS, "1124");

        // 실행 상태를 NONE 으로 되돌림
        _proposals[proposalId].executionStates = IProposalStorage.ExecutionStates.NONE;

        emit ExecutionReverted(proposalId);
    }
}
