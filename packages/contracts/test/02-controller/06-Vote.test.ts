import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import {
    Candidate,
    ProposalPeriod,
    ProposalStates,
    ProposalType,
    SystemProposalType,
    VoteResult,
} from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AssessmentController,
    AssessmentStorage,
    BudgetManager,
    EvaluatorManager,
    ParamStorage,
    ParticipantManager,
    ProposalStorage,
    ReceptionController,
    VoteController,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { time } from "@nomicfoundation/hardhat-network-helpers";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

chai.use(solidity);

describe("Test for Vote - No Ballot", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endAssessTimeStamp: number;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.NORMAL,
        params: [],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
        }
    });

    it("addEvaluator", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.evaluators.length; idx += size) {
            await evaluatorManager
                .connect(deployments.accounts.deployer)
                .addMembers(deployments.accounts.evaluators.slice(idx, idx + size).map((m) => m.address));
        }
    });

    it("createProposal", async () => {
        const fee = proposalData.fundAmount.div(1000);
        await expect(
            receptionController.connect(deployments.accounts.voters[0]).createProposal(proposalData, { value: fee })
        )
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.OPENED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.ASSESSMENT });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endAssessTimeStamp = data.endAssess.toNumber();
        endVoteTimeStamp = data.endVote.toNumber();
    });

    it("postScore", async () => {
        for (const evaluator of deployments.accounts.evaluators) {
            await expect(
                assessmentController.connect(evaluator).postScore(proposalData.proposalId, [10, 10, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostScore");
        }
    });

    it("getAssessmentSummary", async () => {
        expect(await assessmentController.getScoreLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.evaluators.length
        );
        const summary = await assessmentController.getAssessmentSummary(proposalData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([
            10 * deployments.accounts.evaluators.length,
            10 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
        ]);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("send cost of voting", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(voteController.sendVoteCost(proposalData.proposalId))
            .emit(budgetManager, "SentVoteCost")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                amount: voteCost,
                voterCount: deployments.accounts.voters.length,
            });
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(endVoteTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.VOTE);
        expect(data.voteResult).to.be.equal(VoteResult.INVALID_QUORUM);
    });
});

describe("Test for Vote - INVALID_QUORUM", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endAssessTimeStamp: number;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.NORMAL,
        params: [],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
        }
    });

    it("addEvaluator", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.evaluators.length; idx += size) {
            await evaluatorManager
                .connect(deployments.accounts.deployer)
                .addMembers(deployments.accounts.evaluators.slice(idx, idx + size).map((m) => m.address));
        }
    });

    it("createProposal", async () => {
        const fee = proposalData.fundAmount.div(1000);
        await expect(
            receptionController.connect(deployments.accounts.voters[0]).createProposal(proposalData, { value: fee })
        )
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.OPENED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.ASSESSMENT });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endAssessTimeStamp = data.endAssess.toNumber();
        endVoteTimeStamp = data.endVote.toNumber();
    });

    it("postScore", async () => {
        for (const evaluator of deployments.accounts.evaluators) {
            await expect(
                assessmentController.connect(evaluator).postScore(proposalData.proposalId, [10, 10, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostScore");
        }
    });

    it("getAssessmentSummary", async () => {
        expect(await assessmentController.getScoreLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.evaluators.length
        );
        const summary = await assessmentController.getAssessmentSummary(proposalData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([
            10 * deployments.accounts.evaluators.length,
            10 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
        ]);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("send cost of voting", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(voteController.sendVoteCost(proposalData.proposalId))
            .emit(budgetManager, "SentVoteCost")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                amount: voteCost,
                voterCount: deployments.accounts.voters.length,
            });
    });

    it("postBallot", async () => {
        const p = await paramStorage.getVoteQuorumFactor();
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber());
        for (let idx = 0; idx < q; idx++) {
            const voter = deployments.accounts.voters[idx];
            await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.YES);
        }
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(endVoteTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.VOTE);
        expect(data.voteResult).to.be.equal(VoteResult.INVALID_QUORUM);
    });
});

describe("Test for Vote - REJECTED", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endAssessTimeStamp: number;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.NORMAL,
        params: [],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
        }
    });

    it("addEvaluator", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.evaluators.length; idx += size) {
            await evaluatorManager
                .connect(deployments.accounts.deployer)
                .addMembers(deployments.accounts.evaluators.slice(idx, idx + size).map((m) => m.address));
        }
    });

    it("createProposal", async () => {
        const fee = proposalData.fundAmount.div(1000);
        await expect(
            receptionController.connect(deployments.accounts.voters[0]).createProposal(proposalData, { value: fee })
        )
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.OPENED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.ASSESSMENT });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endAssessTimeStamp = data.endAssess.toNumber();
        endVoteTimeStamp = data.endVote.toNumber();
    });

    it("postScore", async () => {
        for (const evaluator of deployments.accounts.evaluators) {
            await expect(
                assessmentController.connect(evaluator).postScore(proposalData.proposalId, [10, 10, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostScore");
        }
    });

    it("getAssessmentSummary", async () => {
        expect(await assessmentController.getScoreLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.evaluators.length
        );
        const summary = await assessmentController.getAssessmentSummary(proposalData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([
            10 * deployments.accounts.evaluators.length,
            10 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
        ]);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("send cost of voting", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(voteController.sendVoteCost(proposalData.proposalId))
            .emit(budgetManager, "SentVoteCost")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                amount: voteCost,
                voterCount: deployments.accounts.voters.length,
            });
    });

    it("postBallot", async () => {
        const p = await paramStorage.getVoteQuorumFactor();
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1; // 34
        const ten = Math.floor(deployments.accounts.voters.length / 10); // 10
        const x = Math.floor((q + ten) / 2); // 22
        const y = Math.floor((q - ten) / 2) + 1; // 13
        expect([q, ten, x, y]).to.be.deep.equal([34, 10, 22, 13]);
        for (let idx = 0; idx < deployments.accounts.voters.length; idx++) {
            const voter = deployments.accounts.voters[idx];
            if (idx < x) {
                await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.YES);
            } else if (x <= idx && idx < x + y) {
                await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.NO);
            }
        }
    });

    it("getVoteSummary", async () => {
        expect(
            (await voteController.getVoteSummary(proposalData.proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([0, 22, 13]);
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(endVoteTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.VOTE);
        expect(data.voteResult).to.be.equal(VoteResult.REJECTED);
    });
});

describe("Test for Vote - APPROVED", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endAssessTimeStamp: number;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.NORMAL,
        params: [],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
        }
    });

    it("addEvaluator", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.evaluators.length; idx += size) {
            await evaluatorManager
                .connect(deployments.accounts.deployer)
                .addMembers(deployments.accounts.evaluators.slice(idx, idx + size).map((m) => m.address));
        }
    });

    it("createProposal", async () => {
        const fee = proposalData.fundAmount.div(1000);
        await expect(
            receptionController.connect(deployments.accounts.voters[0]).createProposal(proposalData, { value: fee })
        )
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.OPENED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.ASSESSMENT });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endAssessTimeStamp = data.endAssess.toNumber();
        endVoteTimeStamp = data.endVote.toNumber();
    });

    it("postScore", async () => {
        for (const evaluator of deployments.accounts.evaluators) {
            await expect(
                assessmentController.connect(evaluator).postScore(proposalData.proposalId, [10, 10, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostScore");
        }
    });

    it("getAssessmentSummary", async () => {
        expect(await assessmentController.getScoreLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.evaluators.length
        );
        const summary = await assessmentController.getAssessmentSummary(proposalData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([
            10 * deployments.accounts.evaluators.length,
            10 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
        ]);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("send cost of voting", async () => {
        const paramValue = await paramStorage.getVoteCost();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(voteController.sendVoteCost(proposalData.proposalId))
            .emit(budgetManager, "SentVoteCost")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                amount: voteCost,
                voterCount: deployments.accounts.voters.length,
            });
    });

    it("postBallot", async () => {
        const p = await paramStorage.getVoteQuorumFactor();
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1; // 34
        const ten = Math.floor(deployments.accounts.voters.length / 10); // 10
        const x = Math.floor((q + ten) / 2); // 22
        const y = Math.floor((q - ten) / 2); // 12

        expect([q, ten, x, y]).to.be.deep.equal([34, 10, 22, 12]);
        for (let idx = 0; idx < deployments.accounts.voters.length; idx++) {
            const voter = deployments.accounts.voters[idx];
            if (idx < x) {
                await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.YES);
            } else if (x <= idx && idx < x + y) {
                await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.NO);
            }
        }
    });

    it("getVoteSummary", async () => {
        expect(
            (await voteController.getVoteSummary(proposalData.proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([0, 22, 12]);
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(endVoteTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.OPENED);
        expect(data.period).to.be.equal(ProposalPeriod.EXECUTION);
        expect(data.voteResult).to.be.equal(VoteResult.APPROVED);
    });
});
