import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { AssessmentResult, ProposalPeriod, ProposalStates, ProposalType, SystemProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AssessmentController,
    AssessmentStorage,
    EvaluatorManager,
    ParticipantManager,
    ProposalStorage,
    ReceptionControllerV2,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";
import { time } from "@nomicfoundation/hardhat-network-helpers";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

chai.use(solidity);

describe("Test for Assessment - No Ballot", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let proposalStorage: ProposalStorage;
    let endAssessTimeStamp: number;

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
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;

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
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.ASSESSMENT);
        expect(data.assessmentResult).to.be.equal(AssessmentResult.REJECTED);
    });
});

describe("Test for Assessment - Rejected", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let assessmentController: AssessmentController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let endAssessTimeStamp: number;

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
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;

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

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(endAssessTimeStamp + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalStates")
            .withNamedArgs({ proposalId: proposalData.proposalId, newState: ProposalStates.CLOSED });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.CLOSED);
        expect(data.period).to.be.equal(ProposalPeriod.ASSESSMENT);
        expect(data.assessmentResult).to.be.equal(AssessmentResult.REJECTED);
    });
});

describe("Test for Assessment - Approved", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let assessmentController: AssessmentController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let endAssessTimeStamp: number;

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
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;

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
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, newPeriod: ProposalPeriod.VOTE });
    });

    it("check proposal", async () => {
        const data = await receptionController.getProposal(proposalData.proposalId);
        expect(data.states).to.be.equal(ProposalStates.OPENED);
        expect(data.period).to.be.equal(ProposalPeriod.VOTE);
        expect(data.assessmentResult).to.be.equal(AssessmentResult.APPROVED);
    });
});
