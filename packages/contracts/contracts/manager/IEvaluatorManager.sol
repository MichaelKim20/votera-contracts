// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IEvaluatorStorage.sol";

/// @notice 제안서의 사전평가 구성원 정보에 필요한 기능을 정의합니다
interface IEvaluatorManager {
    /// @notice 사전평가 구성원인지 체크한다
    /// @param item 지갑주소
    function isMember(address item) external view returns (bool);

    /// @notice 사전평가 구성원의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getMember(uint256 idx) external view returns (address);

    /// @notice 새로운 사전평가 구성원들을 추가한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function addMembers(address[] calldata items) external;

    /// @notice 새로운 사전평가 구성원를 추가한다
    /// @param item 사전평가 구성원의 지갑주소
    function addMember(address item) external;

    /// @notice 기존 사전평가 구성원들을 제거한다
    /// @param items 사전평가 구성원들의 지갑주소로 구성된 배열
    function removeMembers(address[] calldata items) external;

    /// @notice 기존 사전평가 구성원를 제거한다
    /// @param item 사전평가 구성원의 지갑주소
    function removeMember(address item) external;

    /// @notice 전체 사전평가 구성원의 갯수를 제공한다
    function getLength() external view returns (uint256);

    /// @notice 사전평가 구성원들 중 지정된 범위에 존재하는 사전평가 구성원들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getMemberList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);
}
