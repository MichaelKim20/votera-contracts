// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IParticipantStorage.sol";

/// @notice 제안서의 유권자 정보에 필요한 기능을 정의합니다
interface IParticipantManager {
    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getParticipant(uint256 idx) external view returns (IParticipantStorage.ParticipantData memory);

    /// @notice 새로운 유권자들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addParticipants(IParticipantStorage.ParticipantData[] calldata items) external;

    /// @notice 새로운 유권자를 추가한다
    /// @param item 유권자의 지갑주소
    function addParticipant(IParticipantStorage.ParticipantData calldata item) external;

    /// @notice 기존 유권자들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeParticipants(address[] calldata items) external;

    /// @notice 기존 유권자를 제거한다
    /// @param item 유권자의 지갑주소
    function removeParticipant(address item) external;

    /// @notice 검증자 키에 대응하는 지갑주소를 리턴한다
    /// @param validatorKey 검증자의 키
    function voterOf(bytes calldata validatorKey) external view returns (address);

    /// @notice 지갑주소에 대응하는 검증자키를 리턴한다
    /// @param voter 지갑주소
    function validatorKeyOf(address voter) external view returns (bytes memory);

    /// @notice 전체 유권자의 갯수를 제공한다
    function getLength() external view returns (uint256);

    /// @notice 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getParticipantList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IParticipantStorage.ParticipantData[] memory);
}
