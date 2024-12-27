// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParamStorage.sol";

import "../component/Component.sol";
import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 각종변수를 저장하는데 필요한 기능을 제공한다.
contract ParamStorage is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IParamStorage {
    // ================ Storage layout V1 ================
    /// @dev 파라미터 값 저장 매핑
    mapping(string => ParamValue) private _paramValues;
    
    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[49] private __gap;

    event SetParam(
        string indexed name,
        uint256 oldValue,
        uint256 newValue,
        uint256 oldMultiple,
        uint256 newMultiple,
        address indexed triggeredBy,
        uint256 timestamp
    );

    event ParamsExecuted(
        bytes32 indexed proposalId,
        address indexed executor,
        uint256 paramCount,
        uint256 timestamp
    );

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");

        // 재진입 방지를 위해 상태변수 초기화를 먼저 수행
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();

        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARAM_STORAGE_ID(), address(this));

        _setParam("FundProposalFee", 1, 1000);
        _setParam("SystemProposalFee", 100e18, 1);
        _setParam("VoteQuorumFactor", 333333333, 1000000000);
        _setParam("ApprovalDiffPercent", 10, 100);
        _setParam("VoteCost", 5e15, 1);
        _setParam("AssessmentAverage", 7, 1);
        _setParam("AssessmentIndividual", 5, 1);
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
    }

    /// @notice 사업제안의 생성 수수료를 리턴한다
    function getFundProposalFee() external view override returns (ParamValue memory param) {
        return _paramValues["FundProposalFee"];
    }

    /// @notice 시스템 제안의 생성 수수료를 리턴한다
    function getSystemProposalFee() external view override returns (ParamValue memory param) {
        return _paramValues["SystemProposalFee"];
    }

    /// @notice 투표의 정족수를 리턴한다
    function getVoteQuorumFactor() external view override returns (ParamValue memory param) {
        return _paramValues["VoteQuorumFactor"];
    }

    /// @notice 찬성과 반대의 최대차이 퍼센트를 리턴한다
    function getApprovalDiffPercent() external view override returns (ParamValue memory param) {
        return _paramValues["ApprovalDiffPercent"];
    }

    /// @notice 투표비용을 리턴한다
    function getVoteCost() external view override returns (ParamValue memory param) {
        return _paramValues["VoteCost"];
    }

    /// @notice 사전평가 통과기준중 최소평균 값을 리턴한다
    function getAssessmentAverage() external view override returns (ParamValue memory param) {
        return _paramValues["AssessmentAverage"];
    }

    /// @notice 사전평가 통과기준 중 최소 개별 점수를 리턴한다
    function getAssessmentIndividual() external view override returns (ParamValue memory param) {
        return _paramValues["AssessmentIndividual"];
    }

    /// @notice name 에 해당하는 값을 리턴한다
    /// @param name 파라메타의 이름
    function getParam(string memory name) external view override returns (ParamValue memory) {
        return _paramValues[name];
    }

    /// @notice 제안에 설정된 값들을 반영한다
    /// @param proposalId 제안아이디
    function changeParams(bytes32 proposalId) external override onlyExecutionManager {
        // 1. Checks
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        require(
            proposal.states == IProposalStorage.ProposalStates.OPENED &&
                proposal.proposalType == IProposalStorage.ProposalType.SYSTEM &&
                proposal.systemType == IProposalStorage.SystemProposalType.PARAMETER &&
                proposal.period == IProposalStorage.ProposalPeriod.EXECUTION &&
                proposal.executionStates == IProposalStorage.ExecutionStates.IN_PROCESS,
            "1124"
        );

        IProposalStorage.SystemProposalParam[] memory proposalParams = proposal.params;
        uint256 paramsLength = proposalParams.length;
        require(paramsLength > 0, "1123");

        // 반복문에서 상태변경 전에 유효성 검사 수행
        for (uint256 idx = 0; idx < paramsLength; idx++) {
            require(bytes(proposalParams[idx].name).length > 0, "1122");
            require(proposalParams[idx].multiple > 0, "1125");
        }

        // 검증이 완료된 후에 상태 변경 수행
        for (uint256 idx = 0; idx < paramsLength; idx++) {
            _setParam(proposalParams[idx].name, proposalParams[idx].value, proposalParams[idx].multiple);
        }

        getProposalStorage().updateExecutionStates(proposalId);
        emit ParamsExecuted(proposalId, _msgSender(), paramsLength, block.timestamp);
    }

    function _setParam(string memory name, uint256 value, uint256 multiple) internal {
        require(bytes(name).length > 0, "1122");
        require(multiple > 0, "1125");

        // 이전 값 저장
        uint256 oldValue = _paramValues[name].value;
        uint256 oldMultiple = _paramValues[name].multiple;

        // 새로운 값 설정
        _paramValues[name].value = value;
        _paramValues[name].multiple = multiple;

        // 이벤트 발생
        emit SetParam(
            name,
            oldValue,
            value,
            oldMultiple,
            multiple,
            _msgSender(),
            block.timestamp
        );
    }
}
