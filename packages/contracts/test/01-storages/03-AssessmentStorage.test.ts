import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, AssessmentStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import * as assert from "assert";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

describe("Test for AssessmentStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalId: string;

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;

        await addressStorage.setAddress("AssessmentController", deployments.accounts.owner.address);
        await addressStorage.setAddress("ReceptionController", deployments.accounts.owner.address);
        await addressStorage.setAddress("VoteController", deployments.accounts.owner.address);

        expect(await assessmentStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        proposalId = ContractUtils.getRandomId();
        expect(await assessmentStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
    });

    it("createAssessment", async () => {
        expect(await assessmentStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
        await assessmentStorage.connect(deployments.accounts.owner).createAssessment(proposalId);
        expect(await assessmentStorage.isAvailableProposalId(proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await assessmentStorage.getLength()).to.be.equal(1);
    });

    it("setBallot", async () => {
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[0].address, [5, 5, 5, 5, 5]);
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[1].address, [6, 6, 6, 6, 6]);
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[2].address, [7, 7, 7, 7, 7]);
    });

    it("getBallot", async () => {
        expect(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[0].address)).voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[1].address)).voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[2].address)).voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[0].address)).items,
            [5, 5, 5, 5, 5].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[1].address)).items,
            [6, 6, 6, 6, 6].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallot(proposalId, deployments.accounts.voters[2].address)).items,
            [7, 7, 7, 7, 7].map((m) => BigNumber.from(m))
        );
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await assessmentStorage.getSummary(proposalId),
            [18, 18, 18, 18, 18].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await assessmentStorage.getBallotLength(proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalId, 0, 1)).map((m) => m.voter),
            [deployments.accounts.voters[0].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalId, 0, 2)).map((m) => m.voter),
            [deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalId, 1, 3)).map((m) => m.voter),
            [deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalId, 0, 3)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getBallotList(proposalId, 0, 4)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
    });

    it("addComment", async () => {
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .addComment(proposalId, deployments.accounts.voters[0].address, "0");
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .addComment(proposalId, deployments.accounts.voters[1].address, "1");
        await assessmentStorage
            .connect(deployments.accounts.owner)
            .addComment(proposalId, deployments.accounts.voters[2].address, "2");
    });

    it("getCommentLength", async () => {
        expect(await assessmentStorage.getCommentLength(proposalId)).to.be.equal(3);
    });

    it("getCommentList", async () => {
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 0, 1)).map((m) => m.message),
            ["0"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 1, 2)).map((m) => m.message),
            ["1"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 2, 3)).map((m) => m.message),
            ["2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 0, 2)).map((m) => m.message),
            ["0", "1"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 1, 3)).map((m) => m.message),
            ["1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 0, 3)).map((m) => m.message),
            ["0", "1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentStorage.getCommentList(proposalId, 0, 4)).map((m) => m.message),
            ["0", "1", "2"]
        );
    });
});
