// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../component/IComponent.sol";

interface IParticipantStorage {
    function getParticipant(uint256 idx) external view returns (address);

    function addParticipants(address[] calldata items) external;
    function addParticipant(address item) external;

    function removeParticipants(address[] calldata items) external;
    function removeParticipant(address item) external;

    function getLength() external view returns (uint256);

    function getParticipantList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    function createParticipant(bytes32 proposalId) external;

    function getVoterByIndex(
        bytes32 proposalId,
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (address);

    function getVoterList(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (address[] memory);

    function getVoterLength(bytes32 proposalId) external view returns (uint256);

    function isVoter(bytes32 proposalId, address item) external view returns (bool);
}
