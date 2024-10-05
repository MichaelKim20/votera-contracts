import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, VoteStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import * as assert from "assert";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

describe("Test for VoteStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let voteStorage: VoteStorage;
    let proposalId: string;

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        voteStorage = deployments.getContract("VoteStorage") as VoteStorage;

        await addressStorage.setAddress("AssessmentController", deployments.accounts.owner.address);
        await addressStorage.setAddress("ReceptionController", deployments.accounts.owner.address);
        await addressStorage.setAddress("VoteController", deployments.accounts.owner.address);

        expect(await voteStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        proposalId = ContractUtils.getRandomId();
        expect(await voteStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
    });

    it("createVote", async () => {
        expect(await voteStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
        await voteStorage.connect(deployments.accounts.owner).createVote(proposalId);
        expect(await voteStorage.isAvailableProposalId(proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await voteStorage.getLength()).to.be.equal(1);
    });

    it("setBallot", async () => {
        await voteStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[0].address, 0);
        await voteStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[1].address, 1);
        await voteStorage
            .connect(deployments.accounts.owner)
            .setBallot(proposalId, deployments.accounts.voters[2].address, 2);
    });

    it("getBallot", async () => {
        expect((await voteStorage.getBallot(proposalId, deployments.accounts.voters[0].address)).voter).to.be.equal(
            deployments.accounts.voters[0].address
        );
        expect((await voteStorage.getBallot(proposalId, deployments.accounts.voters[1].address)).voter).to.be.equal(
            deployments.accounts.voters[1].address
        );
        expect((await voteStorage.getBallot(proposalId, deployments.accounts.voters[2].address)).voter).to.be.equal(
            deployments.accounts.voters[2].address
        );

        assert.deepStrictEqual(
            (await voteStorage.getBallot(proposalId, deployments.accounts.voters[0].address)).choice,
            0
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallot(proposalId, deployments.accounts.voters[1].address)).choice,
            1
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallot(proposalId, deployments.accounts.voters[2].address)).choice,
            2
        );
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await voteStorage.getSummary(proposalId),
            [1, 1, 1].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await voteStorage.getBallotLength(proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        assert.deepStrictEqual(
            (await voteStorage.getBallotList(proposalId, 0, 1)).map((m) => m.voter),
            [deployments.accounts.voters[0].address]
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallotList(proposalId, 0, 2)).map((m) => m.voter),
            [deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallotList(proposalId, 1, 3)).map((m) => m.voter),
            [deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallotList(proposalId, 0, 3)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
        assert.deepStrictEqual(
            (await voteStorage.getBallotList(proposalId, 0, 4)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
    });
});
