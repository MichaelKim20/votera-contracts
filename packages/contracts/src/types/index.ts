export enum ProposalStates {
    INVALID,
    CREATED,
    FINISHED_ASSESSMENT,
    FINISHED_VOTE,
    FINISHED_WITHDRAWAL,
}

export enum AssessmentResult {
    NONE,
    APPROVED,
    REJECTED,
}

export enum VoteResult {
    NONE,
    APPROVED,
    REJECTED,
    INVALID_QUORUM,
}

export enum WithdrawalStates {
    NONE,
    FINISHED,
}

export enum ProposalType {
    SYSTEM,
    FUND,
}

export enum ProposalPeriod {
    NONE,
    ASSESSMENT,
    VOTE,
    WITHDRAWAL,
    FINISHED,
}

export enum Candidate {
    BLANK,
    YES,
    NO,
}

export enum VoteraComponentID {
    ASSESSMENT_CONTROLLER = "AssessmentController",
    RECEPTION_CONTROLLER = "ReceptionController",
    VOTE_CONTROLLER = "VoteController",
    COMMONS_BUDGET = "CommonsBudget",
    ASSESSMENT_STORAGE = "AssessmentStorage",
    PARAM_STORAGE = "ParamStorage",
    PARTICIPANT_STORAGE = "ParticipantStorage",
    PROPOSAL_STORAGE = "ProposalStorage",
    VOTE_STORAGE = "VoteStorage",
    PARTICIPANT_MANAGER = "ParticipantManager",
}
