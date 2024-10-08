import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalPeriod, ProposalType, VoteraComponentID } from "../../src/types";
import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, AssessmentStorage, ParticipantStorage, ProposalStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import * as assert from "assert";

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

    const proposalCreateData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.users[0].address,
        title: "proposal1",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        participantStorage = deployments.getContract("ParticipantStorage") as ParticipantStorage;

        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);

        expect(await assessmentStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await assessmentStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        for (const voter of deployments.accounts.voters)
            await participantStorage.connect(deployments.accounts.owner).addParticipant(voter.address);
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

    it("getLength", async () => {
        expect(await assessmentStorage.getLength()).to.be.equal(1);
    });

    it("postBallot", async () => {
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address, [5, 5, 5, 5, 5])
        )
            .to.be.emit(assessmentStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [5, 5, 5, 5, 5],
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address, [6, 6, 6, 6, 6])
        )
            .to.be.emit(assessmentStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [6, 6, 6, 6, 6],
            });
        await expect(
            assessmentStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address, [7, 7, 7, 7, 7])
        )
            .to.be.emit(assessmentStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                items: [7, 7, 7, 7, 7],
            });
    });

    it("getBallot", async () => {
        expect(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address))
                .items,
            [5, 5, 5, 5, 5].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address))
                .items,
            [6, 6, 6, 6, 6].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address))
                .items,
            [7, 7, 7, 7, 7].map((m) => BigNumber.from(m))
        );
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await assessmentStorage.getSummary(proposalCreateData.proposalId),
            [18, 18, 18, 18, 18].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await assessmentStorage.getBallotLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalCreateData.proposalId, 0, 1)).map((m) => m.voter),
            [deployments.accounts.voters[0].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalCreateData.proposalId, 0, 2)).map((m) => m.voter),
            [deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalCreateData.proposalId, 1, 3)).map((m) => m.voter),
            [deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalCreateData.proposalId, 0, 3)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalCreateData.proposalId, 0, 4)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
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
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 1)).map((m) => m.message),
            ["0"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 2)).map((m) => m.message),
            ["1"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 2, 3)).map((m) => m.message),
            ["2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 2)).map((m) => m.message),
            ["0", "1"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 1, 3)).map((m) => m.message),
            ["1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 3)).map((m) => m.message),
            ["0", "1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalCreateData.proposalId, 0, 4)).map((m) => m.message),
            ["0", "1", "2"]
        );
    });
});
