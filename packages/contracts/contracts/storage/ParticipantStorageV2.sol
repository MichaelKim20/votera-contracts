// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import { IParticipantStorageV2 } from "./IParticipantStorageV2.sol";
import { ParticipantStorageV1 } from "./ParticipantStorageV1.sol";
import { IParticipantStorage } from "./IParticipantStorage.sol";
import { IProposalStorage } from "./ProposalStorage.sol";
import { VoteraConst } from "../lib/VoteraConst.sol";

/// @notice 유권자에 대한 정보를 저장하는데 필요한 기능을 제공한다.
contract ParticipantStorageV2 is ParticipantStorageV1, IParticipantStorageV2 {
    /// @notice 제안에 대한 유권자정보를 생성한다
    /// @param proposalId 제안아이디
    function createParticipant(
        bytes32 proposalId
    ) external override(IParticipantStorage, ParticipantStorageV1) onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");
        require(_participantPackages[proposalId].proposalId == bytes32(0x00), "1104");

        ParticipantPackage storage package = _participantPackages[proposalId];
        package.proposalId = proposalId;
        package.participants = new address[](0);

        uint256 startIndex = 0;
        uint256 endIndex = 100;
        uint256 last = endIndex <= _participants.length ? endIndex : _participants.length;
        for (uint i = startIndex; i < last; i++) {
            address voter = _participants[i].voter;
            if (!package.exists[voter]) {
                package.participants.push(voter);
                package.exists[voter] = true;
            }
        }
    }

    /// @notice 제안에 대한 유권자정보를 생성한다
    /// @param proposalId 제안아이디
    function createParticipantPart(
        bytes32 proposalId,
        uint256 startIndex,
        uint256 endIndex
    ) external override(IParticipantStorageV2) onlyReceptionController {
        require(proposalId != bytes32(0x0), "1103");

        address storageAddress = addressStorage.getAddress(VoteraConst.PROPOSAL_STORAGE_ID());
        if (storageAddress != address(0)) {
            IProposalStorage.ProposalData memory proposal = IProposalStorage(storageAddress).getProposal(proposalId);
            if (proposal.beginAssess != 0) {
                require(block.timestamp < proposal.beginAssess + 3600 * 10, "1170");
            } else if (proposal.beginVote != 0) {
                require(block.timestamp < proposal.beginVote + 3600 * 10, "1170");
            }
        }

        ParticipantPackage storage package = _participantPackages[proposalId];
        package.proposalId = proposalId;
        require(endIndex > startIndex, "1102");
        uint256 last = endIndex <= _participants.length ? endIndex : _participants.length;
        require(last - startIndex <= VoteraConst.MAX_PARTICIPANTS, "1251");
        for (uint i = startIndex; i < last; i++) {
            address voter = _participants[i].voter;
            if (!package.exists[voter]) {
                package.participants.push(voter);
                package.exists[voter] = true;
            }
        }
    }
}
