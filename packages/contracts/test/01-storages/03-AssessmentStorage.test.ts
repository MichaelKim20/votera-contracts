import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalPeriod, ProposalType, SortType, SystemProposalType, VoteraComponentID } from "../../src/types";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AddressStorage,
    AssessmentStorage,
    EvaluatorStorage,
    ParticipantStorage,
    ProposalStorage,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { Amount } from "../../src/utils/Amount";
chai.use(solidity);

describe("Test for AssessmentStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let proposalStorage: ProposalStorage;
    let assessmentStorage: AssessmentStorage;
    let participantStorage: ParticipantStorage;
    let evaluatorStorage: EvaluatorStorage;

    const proposalCreateData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.users[0].address,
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
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        participantStorage = deployments.getContract("ParticipantStorage") as ParticipantStorage;
        evaluatorStorage = deployments.getContract("EvaluatorStorage") as EvaluatorStorage;

        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.EVALUATOR_MANAGER, deployments.accounts.owner.address);

        expect(await assessmentStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await assessmentStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        for (const validator of deployments.accounts.validators)
            await participantStorage.connect(deployments.accounts.owner).addParticipant(validator);
    });

    it("addEvaluator", async () => {
        for (const evaluator of deployments.accounts.evaluators)
            await evaluatorStorage.connect(deployments.accounts.owner).addMember(evaluator.address);
    });

    it("createProposal", async () => {
        await proposalStorage.connect(deployments.accounts.owner).createProposal(proposalCreateData);
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("createAssessment", async () => {
        expect(await assessmentStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
        await assessmentStorage.connect(deployments.accounts.owner).createAssessment(proposalCreateData.proposalId);
        expect(await assessmentStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("createParticipant", async () => {
        await participantStorage.connect(deployments.accounts.owner).createParticipant(proposalCreateData.proposalId);
    });

    it("createEvaluator", async () => {
        await evaluatorStorage.connect(deployments.accounts.owner).createEvaluator(proposalCreateData.proposalId);
    });

    it("getLength", async () => {
        expect(await assessmentStorage.getLength()).to.be.equal(1);
    });

    it("postScore", async () => {
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postScore(proposalCreateData.proposalId, deployments.accounts.evaluators[0].address, [5, 5, 5, 5, 5])
        )
            .to.be.emit(assessmentStorage, "PostScore")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [5, 5, 5, 5, 5],
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postScore(proposalCreateData.proposalId, deployments.accounts.evaluators[1].address, [6, 6, 6, 6, 6])
        )
            .to.be.emit(assessmentStorage, "PostScore")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [6, 6, 6, 6, 6],
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postScore(proposalCreateData.proposalId, deployments.accounts.evaluators[2].address, [7, 7, 7, 7, 7])
        )
            .to.be.emit(assessmentStorage, "PostScore")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [7, 7, 7, 7, 7],
            });
    });

    it("getScore", async () => {
        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[0].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[0].address);
        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[1].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[1].address);
        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[2].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[2].address);

        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[0].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([5, 5, 5, 5, 5]);
        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[1].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([6, 6, 6, 6, 6]);
        expect(
            (
                await assessmentStorage.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[2].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([7, 7, 7, 7, 7]);
    });

    it("getSummary", async () => {
        expect(
            (await assessmentStorage.getAssessmentSummary(proposalCreateData.proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([18, 18, 18, 18, 18]);
    });

    it("getScoreLength", async () => {
        expect(await assessmentStorage.getScoreLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getScoreList", async () => {
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[0].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[0].address, deployments.accounts.evaluators[1].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[1].address, deployments.accounts.evaluators[2].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[0].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[2].address,
        ]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[0].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[2].address,
        ]);

        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 1, SortType.DSC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[2].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 2, SortType.DSC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[2].address, deployments.accounts.evaluators[1].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 1, 3, SortType.DSC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[1].address, deployments.accounts.evaluators[0].address]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 3, SortType.DSC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[2].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[0].address,
        ]);
        expect(
            (await assessmentStorage.getScoreList(proposalCreateData.proposalId, 0, 4, SortType.DSC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[2].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[0].address,
        ]);
    });

    it("postComment", async () => {
        await expect(
            await assessmentStorage
                .connect(deployments.accounts.owner)
                .postComment(proposalCreateData.proposalId, deployments.accounts.voters[0].address, "0")
        )
            .to.be.emit(assessmentStorage, "PostComment")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                message: "0",
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postComment(proposalCreateData.proposalId, deployments.accounts.voters[1].address, "1")
        )
            .to.be.emit(assessmentStorage, "PostComment")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                message: "1",
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postComment(proposalCreateData.proposalId, deployments.accounts.voters[2].address, "2")
        )
            .to.be.emit(assessmentStorage, "PostComment")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                message: "2",
            });
    });

    it("getCommentLength", async () => {
        expect(await assessmentStorage.getCommentLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getCommentList", async () => {
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 2, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 2, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1", "2"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1", "2"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1", "2"]);

        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 1, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 2, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 2, 3, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 2, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2", "1"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 3, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1", "0"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 3, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2", "1", "0"]);
        expect(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 4, SortType.DSC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2", "1", "0"]);
    });
});
