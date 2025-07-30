// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../component/IComponent.sol";

interface IEvaluatorStorage {
    /// @notice 사전평가 구성원인지 체크한다
    /// @param item 지갑주소
    function isMember(address item) external view returns (bool);

    /// @notice 사전평가 구성원의 주소를 제공한다.
    /// @param idx 배열의 순번
    function getMember(uint256 idx) external view returns (address);

    /// @notice 새로운 사전평가 구성원의 주소들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addMembers(address[] calldata items) external;

    /// @notice 새로운 사전평가 구성원의 주소를 추가한다
    /// @param item 유권자의 지갑주소
    function addMember(address item) external;

    /// @notice 기존 사전평가 구성원의 주소들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeMembers(address[] calldata items) external;

    /// @notice 기존 사전평가 구성원의 주소를 제거한다
    /// @param item 유권자의 지갑주소
    function removeMember(address item) external;

    /// @notice 전체 사전평가 구성원의 주소의 갯수 제공한다
    function getLength() external view returns (uint256);

    /// @notice 사전평가 구성원의 주소들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getMemberList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 제안에 대한 사전평가 구성원의 주소를 생성한다
    /// @param proposalId 제안아이디
    function createEvaluator(bytes32 proposalId) external;

    /// @notice 인덱스에 해당하는 사전평가 구성원의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getEvaluatorByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (address);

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
    ) external view returns (address[] memory);

    /// @notice 전체 사전평가 구성원들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getEvaluatorLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 사전평가 구성원인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 유권자이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isEvaluator(bytes32 proposalId, address item) external view returns (bool);
}
