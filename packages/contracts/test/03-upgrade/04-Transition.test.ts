import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { Candidate, ProposalPeriod, ProposalStates, ProposalType, SystemProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AssessmentController,
    AssessmentStorage,
    BudgetManager,
    EvaluatorManager,
    ExecutionManager,
    ParamStorage,
    ParticipantManager,
    ProposalStorage,
    ReceptionControllerV2,
    VoteControllerV2,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { time } from "@nomicfoundation/hardhat-network-helpers";

import { BigNumber } from "@ethersproject/bignumber";

import { ethers, upgrades } from "hardhat";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

chai.use(solidity);

// tslint:disable-next-line:only-arrow-functions
describe("Test for Transition", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let assessmentController: AssessmentController;
    let voteController: VoteControllerV2;
    let participantManager: ParticipantManager;
    let executionManager: ExecutionManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let budgetManager: BudgetManager;
    let evaluatorManager: EvaluatorManager;
    let endAssessTimeStamp: number;
    let endVoteTimeStamp: number;
    const balances: Map<string, BigNumber> = new Map<string, BigNumber>();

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
        receptionController = deployments.getContract("ReceptionController") as ReceptionControllerV2;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteControllerV2;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        executionManager = deployments.getContract("ExecutionManager") as ExecutionManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`Adding participant validator ${page + 1}/${maxPage}...`);
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
            page++;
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

        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`createParticipantPart: ${page + 1}/${maxPage}...`);
            await receptionController
                .connect(deployments.accounts.voters[0])
                .createParticipantPart(
                    proposalData.proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }
        const data = await receptionController.getProposal(proposalData.proposalId);
        endAssessTimeStamp = data.endAssess.toNumber();
        endVoteTimeStamp = data.endVote.toNumber();
    });

    it("getStates", async () => {
        expect(await receptionController.getStates(proposalData.proposalId)).to.be.equal(ProposalStates.OPENED);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("check period", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.endAssess.sub(data.beginAssess).toNumber()).to.be.equal(
            proposalData.assessmentPeriod.toNumber() * 86400
        );
        expect(data.endVote.sub(data.beginVote).toNumber()).to.be.equal(proposalData.votePeriod.toNumber() * 86400);
    });

    it("postScore", async () => {
        for (const evaluator of deployments.accounts.evaluators) {
            await expect(
                assessmentController.connect(evaluator).postScore(proposalData.proposalId, [5, 5, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostScore");
        }
    });

    it("getAssessmentSummary", async () => {
        expect(await assessmentController.getScoreLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.evaluators.length
        );
        const summary = await assessmentController.getAssessmentSummary(proposalData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
            5 * deployments.accounts.evaluators.length,
        ]);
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

    it("Increase time to end of assessment - 10", async () => {
        await time.increaseTo(endAssessTimeStamp - 10);
    });

    it("transition", async () => {
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.ASSESSMENT);
        await receptionController.transition(proposalData.proposalId);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.ASSESSMENT);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("store balance of voter", async () => {
        for (const voter of deployments.accounts.voters) {
            const balance = await ethers.provider.getBalance(voter.address);
            balances.set(voter.address, balance);
        }
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("send cost of voting", async () => {
        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`sendVoteCostPart: ${page + 1}/${maxPage}...`);
            await expect(
                await voteController
                    .connect(deployments.accounts.owner)
                    .sendVoteCostPart(
                        proposalData.proposalId,
                        idx,
                        Math.min(idx + size, deployments.accounts.validators.length)
                    )
            )
                .emit(budgetManager, "SentVoteCost")
                .withNamedArgs({
                    proposalId: proposalData.proposalId,
                });
            page++;
        }
    });

    it("check the cost of voting", async () => {
        let idx = 0;
        for (const voter of deployments.accounts.voters) {
            const vc = await paramStorage.getVoteCost();
            const voteCost = vc.value.div(vc.multiple);
            const oldBalance = balances.get(voter.address);
            if (oldBalance !== undefined) {
                const newBalance = await ethers.provider.getBalance(voter.address);
                expect(newBalance).to.be.equal(oldBalance.add(voteCost));
            }
            if (idx++ >= 100) break;
        }
    });

    it("postBallot", async () => {
        for (const voter of deployments.accounts.voters) {
            await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.YES);
        }
    });

    it("getVoteSummary", async () => {
        expect(
            (await voteController.getVoteSummary(proposalData.proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([0, deployments.accounts.voters.length, 0]);
    });

    it("getBallotLength", async () => {
        expect(await voteController.getBallotLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.voters.length
        );
    });

    it("Increase time to end of vote - 10", async () => {
        await time.increaseTo(endVoteTimeStamp - 10);
    });

    it("transition", async () => {
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.VOTE);
        await receptionController.transition(proposalData.proposalId);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.VOTE);
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(endVoteTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.EXECUTION });
    });

    it("execution", async () => {
        expect(await executionManager.canBeWithdrawn(proposalData.proposalId)).to.be.equal(true);
        const balance1 = await ethers.provider.getBalance(deployments.accounts.voters[0].address);
        await expect(executionManager.connect(deployments.accounts.voters[0]).execute(proposalData.proposalId))
            .to.be.emit(budgetManager, "Withdrawn")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                proposer: proposalData.proposer,
                amount: proposalData.fundAmount,
            })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.FINISHED });
        const balance2 = await ethers.provider.getBalance(deployments.accounts.voters[0].address);
        expect(balance1.add(proposalData.fundAmount).sub(balance2).toNumber()).to.be.below(1e18);
    });

    it("getStates", async () => {
        expect(await receptionController.getStates(proposalData.proposalId)).to.be.equal(ProposalStates.CLOSED);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.FINISHED);
    });
});
