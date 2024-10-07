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
