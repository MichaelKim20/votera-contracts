export enum ProposalStates {
    INVALID,
    OPENED,
    CLOSED,
}

export enum ProposalPeriod {
    NONE,
    ASSESSMENT,
    VOTE,
    EXECUTION,
    FINISHED,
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

export enum ExecutionStates {
    NONE,
    IN_PROCESS,
    FINISHED,
}

export enum ProposalType {
    SYSTEM,
    FUND,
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
    BUDGET_MANAGER = "BudgetManager",
    ASSESSMENT_STORAGE = "AssessmentStorage",
    PARAM_STORAGE = "ParamStorage",
    PARTICIPANT_STORAGE = "ParticipantStorage",
    PROPOSAL_STORAGE = "ProposalStorage",
    VOTE_STORAGE = "VoteStorage",
    PARTICIPANT_MANAGER = "ParticipantManager",
    EVALUATOR_MANAGER = "EvaluatorManager",
}

export enum SystemProposalType {
    NORMAL,
    PARAMETER,
}

export enum SortType {
    ASC,
    DSC,
}
