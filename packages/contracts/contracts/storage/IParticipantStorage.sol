// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../component/IComponent.sol";

/// @notice 유권자에 대한 정보를 저장하는데 필요한 기능을 정의합니다.
interface IParticipantStorage {
    struct ParticipantData {
        address voter;
        bytes validatorKey;
    }

    function voterOf(bytes calldata validatorKey) external view returns (address);

    function validatorKeyOf(address voter) external view returns (bytes memory);

    function isParticipant(address voter) external view returns (bool);

    /// @notice 유권자의 지갑주소를 제공한다.
    /// @param idx 배열의 순번
    function getParticipant(uint256 idx) external view returns (ParticipantData memory);

    /// @notice 새로운 유권자들을 추가한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function addParticipants(ParticipantData[] calldata items) external;

    /// @notice 새로운 유권자를 추가한다
    /// @param item 유권자의 지갑주소
    function addParticipant(ParticipantData calldata item) external;

    /// @notice 기존 유권자들을 제거한다
    /// @param items 유권자들의 지갑주소로 구성된 배열
    function removeParticipants(address[] calldata items) external;

    /// @notice 기존 유권자를 제거한다
    /// @param item 유권자의 지갑주소
    function removeParticipant(address item) external;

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
    ) external view returns (ParticipantData[] memory);

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    /// @notice 제안에 대한 유권자정보를 생성한다
    /// @param proposalId 제안아이디
    function createParticipant(bytes32 proposalId) external;

    /// @notice 인덱스에 해당하는 유권자의 지갑주소를 제공한다
    /// @param proposalId 제안아이디
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (address);

    /// @notice 전체 유권자들 중 지정된 범위에 존재하는 유권자들을 제공한다
    /// @param proposalId 제안아이디
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    /// @notice 전체 유권자들의 갯수를 제공한다
    /// @param proposalId 제안아이디
    function getVoterLength(bytes32 proposalId) external view returns (uint256);

    /// @notice 유권자인지 체크한다
    /// @param proposalId 제안아이디
    /// @param item 검사할 지갑의 주소
    /// @return 유권자이면 true 를 리턴하고 그렇지 않으면 false 를 리턴한다
    function isVoter(bytes32 proposalId, address item) external view returns (bool);
}
