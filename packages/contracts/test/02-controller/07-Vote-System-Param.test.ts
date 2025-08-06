import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import {
    Candidate,
    ExecutionStates,
    ProposalPeriod,
    ProposalStates,
    ProposalType,
    SystemProposalType,
    VoteResult,
} from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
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

describe("Test for Vote - System Param - VoteCost", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.SYSTEM,
        proposer: deployments.accounts.users[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.PARAMETER,
        params: [
            {
                name: "VoteCost",
                value: BigNumber.from(10).pow(BigNumber.from(18)),
                multiple: BigNumber.from(1),
            },
        ],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endVoteTimeStamp = data.endVote.toNumber();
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
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1;
        const ten = Math.floor(deployments.accounts.voters.length / 10);
        const x = Math.floor((q + ten) / 2);
        const y = Math.floor((q - ten) / 2);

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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.IN_PROCESS })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.FINISHED })
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.FINISHED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.FINISHED);
        expect(data.voteResult).to.be.equal(VoteResult.APPROVED);
    });

    it("check param", async () => {
        const paramValue = await paramStorage.getVoteCost();
        expect(paramValue.value).to.be.deep.equal(BigNumber.from(10).pow(BigNumber.from(18)));
        expect(paramValue.multiple).to.be.deep.equal(BigNumber.from(1));
    });
});

describe("Test for Vote - System Param - AssessmentAverage / AssessmentIndividual", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.SYSTEM,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.PARAMETER,
        params: [
            {
                name: "AssessmentAverage",
                value: BigNumber.from(6),
                multiple: BigNumber.from(1),
            },
            {
                name: "AssessmentIndividual",
                value: BigNumber.from(4),
                multiple: BigNumber.from(1),
            },
        ],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endVoteTimeStamp = data.endVote.toNumber();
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
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1;
        const ten = Math.floor(deployments.accounts.voters.length / 10);
        const x = Math.floor((q + ten) / 2);
        const y = Math.floor((q - ten) / 2);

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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.IN_PROCESS })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.FINISHED })
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.FINISHED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.FINISHED);
        expect(data.voteResult).to.be.equal(VoteResult.APPROVED);
    });

    it("check param", async () => {
        const paramValue = await paramStorage.getAssessmentAverage();
        expect(paramValue.value).to.be.deep.equal(BigNumber.from(6));
        expect(paramValue.multiple).to.be.deep.equal(BigNumber.from(1));
        const paramValue2 = await paramStorage.getAssessmentIndividual();
        expect(paramValue2.value).to.be.deep.equal(BigNumber.from(4));
        expect(paramValue2.multiple).to.be.deep.equal(BigNumber.from(1));
    });
});

describe("Test for Vote - System Param - VoteQuorumFactor / ApprovalDiffPercent", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.SYSTEM,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.PARAMETER,
        params: [
            {
                name: "VoteQuorumFactor",
                value: BigNumber.from(500),
                multiple: BigNumber.from(1000),
            },
            {
                name: "ApprovalDiffPercent",
                value: BigNumber.from(15),
                multiple: BigNumber.from(100),
            },
        ],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endVoteTimeStamp = data.endVote.toNumber();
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
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1;
        const ten = Math.floor(deployments.accounts.voters.length / 10);
        const x = Math.floor((q + ten) / 2);
        const y = Math.floor((q - ten) / 2);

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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.IN_PROCESS })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.FINISHED })
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.FINISHED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.FINISHED);
        expect(data.voteResult).to.be.equal(VoteResult.APPROVED);
    });

    it("check param", async () => {
        const paramValue = await paramStorage.getVoteQuorumFactor();
        expect(paramValue.value).to.be.deep.equal(BigNumber.from(500));
        expect(paramValue.multiple).to.be.deep.equal(BigNumber.from(1000));
        const paramValue2 = await paramStorage.getApprovalDiffPercent();
        expect(paramValue2.value).to.be.deep.equal(BigNumber.from(15));
        expect(paramValue2.multiple).to.be.deep.equal(BigNumber.from(100));
    });
});

describe("Test for Vote - System Param - FundProposalFee / SystemProposalFee", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let voteController: VoteController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let paramStorage: ParamStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let endVoteTimeStamp: number;

    const proposalData = {
        proposalType: ProposalType.SYSTEM,
        proposer: deployments.accounts.voters[0].address,
        title: "proposal1",
        description: "This is a sample proposal.\nFor more information, please refer to the document",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
        systemType: SystemProposalType.PARAMETER,
        params: [
            {
                name: "FundProposalFee",
                value: BigNumber.from(1),
                multiple: BigNumber.from(100),
            },
            {
                name: "SystemProposalFee",
                value: BigNumber.from(1000).mul(BigNumber.from(10).pow(BigNumber.from(18))),
                multiple: BigNumber.from(1),
            },
        ],
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
        const data = await receptionController.getProposal(proposalData.proposalId);
        endVoteTimeStamp = data.endVote.toNumber();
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
        const q = Math.floor((deployments.accounts.voters.length * p.value.toNumber()) / p.multiple.toNumber()) + 1;
        const ten = Math.floor(deployments.accounts.voters.length / 10);
        const x = Math.floor((q + ten) / 2);
        const y = Math.floor((q - ten) / 2);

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
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.IN_PROCESS })
            .to.be.emit(proposalStorage, "UpdatedExecutionStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ExecutionStates.FINISHED })
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.FINISHED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.FINISHED);
        expect(data.voteResult).to.be.equal(VoteResult.APPROVED);
    });

    it("check param", async () => {
        const paramValue = await paramStorage.getFundProposalFee();
        expect(paramValue.value).to.be.deep.equal(BigNumber.from(1));
        expect(paramValue.multiple).to.be.deep.equal(BigNumber.from(100));
        const paramValue2 = await paramStorage.getSystemProposalFee();
        expect(paramValue2.value).to.be.deep.equal(
            BigNumber.from(1000).mul(BigNumber.from(10).pow(BigNumber.from(18)))
        );
        expect(paramValue2.multiple).to.be.deep.equal(BigNumber.from(1));
    });
});
