// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "../storage/IParamStorage.sol";
import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../service/ICommonsBudget.sol";

contract Controller {
    struct ContractAddresses {
        address param;
        address proposal;
        address assessment;
        address participant;
        address vote;
        address commonsBudget;
    }
    IParamStorage internal paramStorage;
    IProposalStorage internal proposalStorage;
    IAssessmentStorage internal assessmentStorage;
    IParticipantStorage internal participantStorage;
    IVoteStorage internal voteStorage;
    ICommonsBudget internal commonsBudget;

    constructor(ContractAddresses memory addresses) {
        paramStorage = IParamStorage(addresses.param);
        proposalStorage = IProposalStorage(addresses.proposal);
        assessmentStorage = IAssessmentStorage(addresses.assessment);
        voteStorage = IVoteStorage(addresses.vote);
        participantStorage = IParticipantStorage(addresses.participant);
        commonsBudget = ICommonsBudget(addresses.commonsBudget);
    }
}
