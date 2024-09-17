// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

interface IParticipantStorage {
    function getParticipant(uint256 idx) external view returns (address);

    function addParticipant(address item) external;

    function removeParticipant(address item) external;

    function getLength() external view returns (uint256);

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);

    function createParticipantPackage(bytes32 proposalId) external;

    function getItemOfProposal(bytes32 proposalId, uint256 idx) external view returns (address);

    function getLengthOfProposal(bytes32 proposalId) external view returns (uint256);

    function isParticipantOfProposal(bytes32 proposalId, address item) external view returns (bool);
}
