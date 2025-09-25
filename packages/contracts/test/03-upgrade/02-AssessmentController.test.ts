import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalType, SortType, SystemProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AddressStorage,
    AssessmentController,
    EvaluatorManager,
    ParticipantManager,
    ReceptionControllerV2,
    VoteControllerV2,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

chai.use(solidity);

describe("Test for AssessmentController", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let assessmentController: AssessmentController;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let addressStorage: AddressStorage;
    let voteController: VoteControllerV2;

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
        receptionController = deployments.getContract("ReceptionController") as ReceptionControllerV2;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        voteController = deployments.getContract("VoteController") as VoteControllerV2;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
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

    it("Pause and Unpause", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });

    it("createProposal", async () => {
        const fee = proposalCreateData.fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData, { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);

        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`createParticipantPart: ${page + 1}/${maxPage}...`);
            await receptionController
                .connect(deployments.accounts.voters[0])
                .createParticipantPart(
                    proposalCreateData.proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }

        page = 0;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`sendVoteCostPart: ${page + 1}/${maxPage}...`);
            await voteController
                .connect(deployments.accounts.owner)
                .sendVoteCostPart(
                    proposalCreateData.proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("postScore", async () => {
        await assessmentController
            .connect(deployments.accounts.evaluators[0])
            .postScore(proposalCreateData.proposalId, [5, 5, 5, 5, 5]);
        await assessmentController
            .connect(deployments.accounts.evaluators[1])
            .postScore(proposalCreateData.proposalId, [6, 6, 6, 6, 6]);
        await assessmentController
            .connect(deployments.accounts.evaluators[2])
            .postScore(proposalCreateData.proposalId, [7, 7, 7, 7, 7]);
    });

    it("getScore", async () => {
        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[0].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[0].address);
        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[1].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[1].address);
        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[2].address
                )
            ).evaluator
        ).to.be.equal(deployments.accounts.evaluators[2].address);

        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[0].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([5, 5, 5, 5, 5]);
        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[1].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([6, 6, 6, 6, 6]);
        expect(
            (
                await assessmentController.getScore(
                    proposalCreateData.proposalId,
                    deployments.accounts.evaluators[2].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([7, 7, 7, 7, 7]);
    });

    it("getAssessmentSummary", async () => {
        const summary = await assessmentController.getAssessmentSummary(proposalCreateData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([18, 18, 18, 18, 18]);
    });

    it("getScoreLength", async () => {
        expect(await assessmentController.getScoreLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getScoreList", async () => {
        expect(
            (await assessmentController.getScoreList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[0].address]);
        expect(
            (await assessmentController.getScoreList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[0].address, deployments.accounts.evaluators[1].address]);
        expect(
            (await assessmentController.getScoreList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([deployments.accounts.evaluators[1].address, deployments.accounts.evaluators[2].address]);
        expect(
            (await assessmentController.getScoreList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[0].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[2].address,
        ]);
        expect(
            (await assessmentController.getScoreList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.evaluator
            )
        ).to.be.deep.equal([
            deployments.accounts.evaluators[0].address,
            deployments.accounts.evaluators[1].address,
            deployments.accounts.evaluators[2].address,
        ]);
    });

    it("postComment", async () => {
        await assessmentController
            .connect(deployments.accounts.voters[0])
            .postComment(proposalCreateData.proposalId, "0");
        await assessmentController
            .connect(deployments.accounts.voters[1])
            .postComment(proposalCreateData.proposalId, "1");
        await assessmentController
            .connect(deployments.accounts.voters[2])
            .postComment(proposalCreateData.proposalId, "2");
    });

    it("getCommentLength", async () => {
        expect(await assessmentController.getCommentLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getCommentList", async () => {
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 1, 2, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 2, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["2"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["1", "2"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1", "2"]);
        expect(
            (await assessmentController.getCommentList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.message
            )
        ).to.be.deep.equal(["0", "1", "2"]);
    });

    it("should not allow operations when paused", async () => {
        await addressStorage.connect(deployments.accounts.deployer).pause();

        await expect(
            assessmentController
                .connect(deployments.accounts.voters[0])
                .postScore(proposalCreateData.proposalId, [5, 5, 5, 5, 5])
        ).to.be.revertedWith("1341");

        await expect(
            assessmentController
                .connect(deployments.accounts.voters[0])
                .postComment(proposalCreateData.proposalId, "Test comment")
        ).to.be.revertedWith("1341");

        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });
});
