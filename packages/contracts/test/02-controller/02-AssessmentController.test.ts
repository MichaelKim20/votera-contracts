import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalType, SortType, SystemProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import { AssessmentController, ParticipantManager, ReceptionController } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

chai.use(solidity);

describe("Test for AssessmentController", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let participantManager: ParticipantManager;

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
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        for (const voter of deployments.accounts.voters)
            await participantManager.connect(deployments.accounts.owner).addParticipant(voter.address);
    });

    it("createProposal", async () => {
        const fee = proposalCreateData.fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.owner)
            .createProposal(proposalCreateData, { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("postBallot", async () => {
        await assessmentController
            .connect(deployments.accounts.voters[0])
            .postBallot(proposalCreateData.proposalId, [5, 5, 5, 5, 5]);
        await assessmentController
            .connect(deployments.accounts.voters[1])
            .postBallot(proposalCreateData.proposalId, [6, 6, 6, 6, 6]);
        await assessmentController
            .connect(deployments.accounts.voters[2])
            .postBallot(proposalCreateData.proposalId, [7, 7, 7, 7, 7]);
    });

    it("getBallot", async () => {
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[0].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[1].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[2].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[0].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([5, 5, 5, 5, 5]);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[1].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([6, 6, 6, 6, 6]);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData.proposalId,
                    deployments.accounts.voters[2].address
                )
            ).items.map((m) => m.toNumber())
        ).to.be.deep.equal([7, 7, 7, 7, 7]);
    });

    it("getSummary", async () => {
        const summary = await assessmentController.getSummary(proposalCreateData.proposalId);
        expect(summary.map((m) => m.toNumber())).to.be.deep.equal([18, 18, 18, 18, 18]);
    });

    it("getBallotLength", async () => {
        expect(await assessmentController.getBallotLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        expect(
            (await assessmentController.getBallotList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[0].address]);
        expect(
            (await assessmentController.getBallotList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]);
        expect(
            (await assessmentController.getBallotList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]);
        expect(
            (await assessmentController.getBallotList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);
        expect(
            (await assessmentController.getBallotList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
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
});
