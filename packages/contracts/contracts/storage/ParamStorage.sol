// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IParamStorage.sol";

import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract ParamStorage is Component, IParamStorage {
    mapping(string => ParamValue) private params;

    event SetParam(string name, uint256 value, uint256 multiple);
    event Executed(bytes32 proposalId, address proposer);

    constructor(address addr) Component(addr) {
        addressStorage.setAddress(VoteraConst.PARAM_STORAGE_ID(), address(this));
        _setParam("FundProposalFee", 1, 1000);
        _setParam("SystemProposalFee", 100e18, 1);
        _setParam("VoteQuorumFactor", 333333333, 1000000000);
        _setParam("ApprovalDiffPercent", 10, 100);
        _setParam("VoteCost", 5e15, 1);
        _setParam("AssessmentAverage", 7, 1);
        _setParam("AssessmentIndividual", 5, 1);
    }

    function getFundProposalFee() external view override returns (ParamValue memory param) {
        return params["FundProposalFee"];
    }

    function getSystemProposalFee() external view override returns (ParamValue memory param) {
        return params["SystemProposalFee"];
    }

    function getVoteQuorumFactor() external view override returns (ParamValue memory param) {
        return params["VoteQuorumFactor"];
    }

    function getApprovalDiffPercent() external view override returns (ParamValue memory param) {
        return params["ApprovalDiffPercent"];
    }

    function getVoteCost() external view override returns (ParamValue memory param) {
        return params["VoteCost"];
    }

    function getAssessmentAverage() external view override returns (ParamValue memory param) {
        return params["AssessmentAverage"];
    }

    function getAssessmentIndividual() external view override returns (ParamValue memory param) {
        return params["AssessmentIndividual"];
    }

    function getParam(string memory name) external view override returns (ParamValue memory) {
        return params[name];
    }

    function changeParams(bytes32 proposalId) external override onlyExecutionManager {
        IProposalStorage.ProposalData memory proposal = getProposalStorage().getProposal(proposalId);
        require(proposal.states == IProposalStorage.ProposalStates.OPENED, "E2002");
        require(proposal.proposalType == IProposalStorage.ProposalType.SYSTEM, "E2021");
        require(proposal.systemType == IProposalStorage.SystemProposalType.PARAMETER, "E2025");
        require(proposal.period == IProposalStorage.ProposalPeriod.EXECUTION, "E2022");
        require(proposal.executionStates == IProposalStorage.ExecutionStates.NONE, "E2023");

        for (uint256 idx = 0; idx < proposal.params.length; idx++) {
            _setParam(proposal.params[idx].name, proposal.params[idx].value, proposal.params[idx].multiple);
        }

        getProposalStorage().updateExecutionStates(proposalId);
        emit Executed(proposalId, msg.sender);
    }

    function _setParam(string memory name, uint256 value, uint256 multiple) internal {
        params[name].value = value;
        params[name].multiple = multiple;

        emit SetParam(name, value, multiple);
    }
}
