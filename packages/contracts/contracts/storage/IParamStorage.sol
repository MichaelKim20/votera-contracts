// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

interface IParamStorage {
    struct ParamValue {
        uint256 value;
        uint256 multiple;
    }
    function getFundProposalFee() external view returns (ParamValue memory param);
    function getSystemProposalFee() external view returns (ParamValue memory param);
    function getVoteQuorumFactor() external view returns (ParamValue memory param);
    function getApprovalDiffPercent() external view returns (ParamValue memory param);
    function getVoteCost() external view returns (ParamValue memory param);
    function getAssessmentAverage() external view returns (ParamValue memory param);
    function getAssessmentIndividual() external view returns (ParamValue memory param);
    function getParam(string memory name) external view returns (ParamValue memory);
    function changeParams(bytes32 proposalId) external;
}
