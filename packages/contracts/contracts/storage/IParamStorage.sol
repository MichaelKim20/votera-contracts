// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IParamStorage {
    struct ParamValue {
        uint256 value;
        uint256 multiple;
    }
    function setFundProposalFee(uint256 value, uint256 multiple) external;
    function getFundProposalFee() external view returns (ParamValue memory param);
    function setSystemProposalFee(uint256 value, uint256 multiple) external;
    function getSystemProposalFee() external view returns (ParamValue memory param);
    function setVoteQuorumFactor(uint256 value, uint256 multiple) external;
    function getVoteQuorumFactor() external view returns (ParamValue memory param);
    function setApprovalDiffPercent(uint256 value, uint256 multiple) external;
    function getApprovalDiffPercent() external view returns (ParamValue memory param);
    function setVoterFee(uint256 value, uint256 multiple) external;
    function getVoterFee() external view returns (ParamValue memory param);
    function setAssessmentAverage(uint256 value, uint256 multiple) external;
    function getAssessmentAverage() external view returns (ParamValue memory param);
    function setAssessmentIndividual(uint256 value, uint256 multiple) external;
    function getAssessmentIndividual() external view returns (ParamValue memory param);
}
