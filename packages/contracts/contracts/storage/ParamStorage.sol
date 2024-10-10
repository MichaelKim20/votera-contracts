// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "@openzeppelin/contracts/access/Ownable.sol";

import "./IParamStorage.sol";

import "../component/Component.sol";
import "../lib/VoteraConst.sol";

contract ParamStorage is Ownable, Component, IParamStorage {
    mapping(string => ParamValue) private params;

    event SetParam(string name, uint256 value, uint256 multiple);

    constructor(address addr) Component(addr) Ownable() {
        addressStorage.setAddress(VoteraConst.PARAM_STORAGE_ID(), address(this));
        setParam("FundProposalFee", 1, 1000);
        setParam("SystemProposalFee", 100e18, 1);
        setParam("VoteQuorumFactor", 333333333, 1000000000);
        setParam("ApprovalDiffPercent", 10, 100);
        setParam("VoterFee", 5e15, 1);
        setParam("AssessmentAverage", 7, 1);
        setParam("AssessmentIndividual", 5, 1);
    }

    function setFundProposalFee(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("FundProposalFee", value, multiple);
    }

    function getFundProposalFee() external view override returns (ParamValue memory param) {
        return params["FundProposalFee"];
    }

    function setSystemProposalFee(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("SystemProposalFee", value, multiple);
    }

    function getSystemProposalFee() external view override returns (ParamValue memory param) {
        return params["SystemProposalFee"];
    }

    function setVoteQuorumFactor(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("VoteQuorumFactor", value, multiple);
    }

    function getVoteQuorumFactor() external view override returns (ParamValue memory param) {
        return params["VoteQuorumFactor"];
    }

    function setApprovalDiffPercent(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("ApprovalDiffPercent", value, multiple);
    }

    function getApprovalDiffPercent() external view override returns (ParamValue memory param) {
        return params["ApprovalDiffPercent"];
    }

    function setVoterFee(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("VoterFee", value, multiple);
    }

    function getVoterFee() external view override returns (ParamValue memory param) {
        return params["VoterFee"];
    }

    function setAssessmentAverage(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("AssessmentAverage", value, multiple);
    }

    function getAssessmentAverage() external view override returns (ParamValue memory param) {
        return params["AssessmentAverage"];
    }

    function setAssessmentIndividual(uint256 value, uint256 multiple) external override onlyOwner {
        setParam("AssessmentIndividual", value, multiple);
    }

    function getAssessmentIndividual() external view override returns (ParamValue memory param) {
        return params["AssessmentIndividual"];
    }

    function setParam(string memory name, uint256 value, uint256 multiple) internal {
        params[name].value = value;
        params[name].multiple = multiple;

        emit SetParam(name, value, multiple);
    }
}
