// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

/// @notice 제안서의 유권자 정보에 필요한 기능을 정의합니다
interface IParticipantManager {
    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getParticipant(uint256 idx) external view returns (address);

    /// @notice 새로운 유권자들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addParticipants(address[] calldata items) external;

    /// @notice 새로운 유권자를 추가한다
    /// @param item 유권자의 지갑주소
    function addParticipant(address item) external;

    /// @notice 기존 유권자들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeParticipants(address[] calldata items) external;

    /// @notice 기존 유권자를 제거한다
    /// @param item 유권자의 지갑주소
    function removeParticipant(address item) external;
}
