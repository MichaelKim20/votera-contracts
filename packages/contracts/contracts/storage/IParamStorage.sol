// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

/// @notice 각종변수를 저장하는데 필요한 기능을 정의합니다.
interface IParamStorage {
    struct ParamValue {
        uint256 value;
        uint256 multiple;
    }

    /// @notice 사업제안의 생성 수수료를 리턴한다
    function getFundProposalFee() external view returns (ParamValue memory param);

    /// @notice 시스템 제안의 생성 수수료를 리턴한다
    function getSystemProposalFee() external view returns (ParamValue memory param);

    /// @notice 투표의 정족수를 리턴한다
    function getVoteQuorumFactor() external view returns (ParamValue memory param);

    /// @notice 찬성과 반대의 최대차이 퍼센트를 리턴한다
    function getApprovalDiffPercent() external view returns (ParamValue memory param);

    /// @notice 투표비용을 리턴한다
    function getVoteCost() external view returns (ParamValue memory param);

    /// @notice 사전평가 통과기준중 최소평균 값을 리턴한다
    function getAssessmentAverage() external view returns (ParamValue memory param);

    /// @notice 사전평가 통과기준 중 최소 개별 점수를 리턴한다
    function getAssessmentIndividual() external view returns (ParamValue memory param);

    /// @notice name 에 해당하는 값을 리턴한다
    /// @param name 파라메타의 이름
    function getParam(string memory name) external view returns (ParamValue memory);

    /// @notice 제안에 설정된 값들을 반영한다
    /// @param proposalId 제안아이디
    function changeParams(bytes32 proposalId) external;
}
