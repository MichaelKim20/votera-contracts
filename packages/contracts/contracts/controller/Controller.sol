// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.0;

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";

contract Controller {
    struct StorageAddresses {
        address proposal;
        address assessment;
        address participant;
        address vote;
    }
    IProposalStorage internal proposalStorage;
    IAssessmentStorage internal assessmentStorage;
    IParticipantStorage internal participantStorage;
    IVoteStorage internal voteStorage;

    constructor(StorageAddresses memory addresses) {
        proposalStorage = IProposalStorage(addresses.proposal);
        assessmentStorage = IAssessmentStorage(addresses.assessment);
        voteStorage = IVoteStorage(addresses.vote);
        participantStorage = IParticipantStorage(addresses.participant);
    }
}
