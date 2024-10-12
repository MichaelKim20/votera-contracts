// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IProposalStorage.sol";
import "../component/IComponent.sol";

interface IReceptionController {
    struct ProposalCreateData {
        IProposalStorage.ProposalType proposalType;
        string title;
        string description;
        bytes32 proposalId;
        uint256 fundAmount;
        uint256 assessmentPeriod;
        uint256 votePeriod;
        bytes32 documentId;
        IProposalStorage.SystemProposalType systemType;
        IProposalStorage.SystemProposalParam[] params;
    }

    function isAvailableProposalId(bytes32 proposalId) external view returns (bool);
    function createProposal(ProposalCreateData calldata data) external payable;
    function getProposal(bytes32 proposalId) external view returns (IProposalStorage.ProposalData memory);
    function getProposalByIndex(
        uint256 idx,
        IComponent.SortType sortType
    ) external view returns (IProposalStorage.ProposalData memory);
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        IComponent.SortType sortType
    ) external view returns (IProposalStorage.ProposalData[] memory);
    function getLength() external view returns (uint256);

    function transition(bytes32 proposalId) external;
    function getStates(bytes32 proposalId) external view returns (IProposalStorage.ProposalStates);
    function getPeriod(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);
    function getPeriodToTransition(bytes32 proposalId) external view returns (IProposalStorage.ProposalPeriod);
}
