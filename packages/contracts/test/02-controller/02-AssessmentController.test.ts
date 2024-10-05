import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, AssessmentController, ReceptionController } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import * as assert from "assert";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { Amount } from "../../src/utils/Amount";
chai.use(solidity);

describe("Test for AssessmentController", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;

    const proposalCreateData = [
        {
            proposalType: 1,
            proposer: deployments.accounts.users[0].address,
            title: "proposal1",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: Amount.make(1000000, 18).value,
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
        },
    ];
    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("addProposal", async () => {
        const fee = proposalCreateData[0].fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.owner)
            .addProposal(proposalCreateData[0], { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("setBallot", async () => {
        await assessmentController
            .connect(deployments.accounts.voters[0])
            .setBallot(proposalCreateData[0].proposalId, [5, 5, 5, 5, 5]);
        await assessmentController
            .connect(deployments.accounts.voters[1])
            .setBallot(proposalCreateData[0].proposalId, [6, 6, 6, 6, 6]);
        await assessmentController
            .connect(deployments.accounts.voters[2])
            .setBallot(proposalCreateData[0].proposalId, [7, 7, 7, 7, 7]);
    });

    it("getBallot", async () => {
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[0].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[1].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[2].address
                )
            ).voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        assert.deepStrictEqual(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[0].address
                )
            ).items,
            [5, 5, 5, 5, 5].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[1].address
                )
            ).items,
            [6, 6, 6, 6, 6].map((m) => BigNumber.from(m))
        );
        assert.deepStrictEqual(
            (
                await assessmentController.getBallot(
                    proposalCreateData[0].proposalId,
                    deployments.accounts.voters[2].address
                )
            ).items,
            [7, 7, 7, 7, 7].map((m) => BigNumber.from(m))
        );
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await assessmentController.getSummary(proposalCreateData[0].proposalId),
            [18, 18, 18, 18, 18].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await assessmentController.getBallotLength(proposalCreateData[0].proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        assert.deepStrictEqual(
            (await assessmentController.getBallotList(proposalCreateData[0].proposalId, 0, 1)).map((m) => m.voter),
            [deployments.accounts.voters[0].address]
        );
        assert.deepStrictEqual(
            (await assessmentController.getBallotList(proposalCreateData[0].proposalId, 0, 2)).map((m) => m.voter),
            [deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]
        );
        assert.deepStrictEqual(
            (await assessmentController.getBallotList(proposalCreateData[0].proposalId, 1, 3)).map((m) => m.voter),
            [deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]
        );
        assert.deepStrictEqual(
            (await assessmentController.getBallotList(proposalCreateData[0].proposalId, 0, 3)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
        assert.deepStrictEqual(
            (await assessmentController.getBallotList(proposalCreateData[0].proposalId, 0, 4)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
    });

    it("addComment", async () => {
        await assessmentController
            .connect(deployments.accounts.voters[0])
            .addComment(proposalCreateData[0].proposalId, "0");
        await assessmentController
            .connect(deployments.accounts.voters[1])
            .addComment(proposalCreateData[0].proposalId, "1");
        await assessmentController
            .connect(deployments.accounts.voters[2])
            .addComment(proposalCreateData[0].proposalId, "2");
    });

    it("getCommentLength", async () => {
        expect(await assessmentController.getCommentLength(proposalCreateData[0].proposalId)).to.be.equal(3);
    });

    it("getCommentList", async () => {
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 0, 1)).map((m) => m.message),
            ["0"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 1, 2)).map((m) => m.message),
            ["1"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 2, 3)).map((m) => m.message),
            ["2"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 0, 2)).map((m) => m.message),
            ["0", "1"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 1, 3)).map((m) => m.message),
            ["1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 0, 3)).map((m) => m.message),
            ["0", "1", "2"]
        );
        assert.deepStrictEqual(
            (await assessmentController.getCommentList(proposalCreateData[0].proposalId, 0, 4)).map((m) => m.message),
            ["0", "1", "2"]
        );
    });
});
