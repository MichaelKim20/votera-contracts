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
    mapping(string => ParamValue) private params;

    event SetParam(string name, uint256 value, uint256 multiple);
    event Executed(bytes32 proposalId, address proposer);

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.PARAM_STORAGE_ID(), address(this));
        _setParam("FundProposalFee", 1, 1000);
        _setParam("SystemProposalFee", 100e18, 1);
        _setParam("VoteQuorumFactor", 333333333, 1000000000);
        _setParam("ApprovalDiffPercent", 10, 100);
        _setParam("VoteCost", 5e15, 1);
        _setParam("AssessmentAverage", 7, 1);
        _setParam("AssessmentIndividual", 5, 1);
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "Unauthorized access");
    }

    /// @notice 사업제안의 생성 수수료를 리턴한다
    function getFundProposalFee() external view override returns (ParamValue memory param) {
        return params["FundProposalFee"];
    }

    /// @notice 시스템 제안의 생성 수수료를 리턴한다
    function getSystemProposalFee() external view override returns (ParamValue memory param) {
        return params["SystemProposalFee"];
    }

    /// @notice 투표의 정족수를 리턴한다
    function getVoteQuorumFactor() external view override returns (ParamValue memory param) {
        return params["VoteQuorumFactor"];
    }

    /// @notice 찬성과 반대의 최대차이 퍼센트를 리턴한다
    function getApprovalDiffPercent() external view override returns (ParamValue memory param) {
        return params["ApprovalDiffPercent"];
    }

    /// @notice 투표비용을 리턴한다
    function getVoteCost() external view override returns (ParamValue memory param) {
        return params["VoteCost"];
    }

    /// @notice 사전평가 통과기준중 최소평균 값을 리턴한다
    function getAssessmentAverage() external view override returns (ParamValue memory param) {
        return params["AssessmentAverage"];
    }

    /// @notice 사전평가 통과기준 중 최소 개별 점수를 리턴한다
    function getAssessmentIndividual() external view override returns (ParamValue memory param) {
        return params["AssessmentIndividual"];
    }

    /// @notice name 에 해당하는 값을 리턴한다
    /// @param name 파라메타의 이름
    function getParam(string memory name) external view override returns (ParamValue memory) {
        return params[name];
    }

    /// @notice 제안에 설정된 값들을 반영한다
    /// @param proposalId 제안아이디
    function changeParams(bytes32 proposalId) external override onlyExecutionManager {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "1114");
        require(proposal.proposalType == IProposalStorage.ProposalType.SYSTEM, "1106");
        require(proposal.systemType == IProposalStorage.SystemProposalType.PARAMETER, "1109");
        require(proposal.period == IProposalStorage.ProposalPeriod.EXECUTION, "1107");
        require(proposal.executionStates == IProposalStorage.ExecutionStates.NONE, "1108");

        for (uint256 idx = 0; idx < proposal.params.length; idx++) {
            _setParam(proposal.params[idx].name, proposal.params[idx].value, proposal.params[idx].multiple);
        }

        getProposalStorage().updateExecutionStates(proposalId);
        emit Executed(proposalId, _msgSender());
    }

    function _setParam(string memory name, uint256 value, uint256 multiple) internal {
        params[name].value = value;
        params[name].multiple = multiple;

        emit SetParam(name, value, multiple);
    }
}
