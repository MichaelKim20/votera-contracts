import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, ReceptionController, VoteController } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import * as assert from "assert";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { Amount } from "../../src/utils/Amount";
chai.use(solidity);

describe("Test for VoteController", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let receptionController: ReceptionController;
    let voteController: VoteController;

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
        voteController = deployments.getContract("VoteController") as VoteController;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("addProposal", async () => {
        const fee = proposalCreateData[0].fundAmount.div(1000);
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
        await receptionController
            .connect(deployments.accounts.owner)
            .addProposal(proposalCreateData[0], { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("setBallot", async () => {
        await voteController.connect(deployments.accounts.voters[0]).setBallot(proposalCreateData[0].proposalId, 0);
        await voteController.connect(deployments.accounts.voters[1]).setBallot(proposalCreateData[0].proposalId, 1);
        await voteController.connect(deployments.accounts.voters[2]).setBallot(proposalCreateData[0].proposalId, 2);
    });

    it("getBallot", async () => {
        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[0].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[1].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[2].address))
                .voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        assert.deepStrictEqual(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[0].address))
                .choice,
            0
        );
        assert.deepStrictEqual(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[1].address))
                .choice,
            1
        );
        assert.deepStrictEqual(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[2].address))
                .choice,
            2
        );
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await voteController.getSummary(proposalCreateData[0].proposalId),
            [1, 1, 1].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await voteController.getBallotLength(proposalCreateData[0].proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        assert.deepStrictEqual(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 1)).map((m) => m.voter),
            [deployments.accounts.voters[0].address]
        );
        assert.deepStrictEqual(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 2)).map((m) => m.voter),
            [deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]
        );
        assert.deepStrictEqual(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 1, 3)).map((m) => m.voter),
            [deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]
        );
        assert.deepStrictEqual(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 3)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
        assert.deepStrictEqual(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 4)).map((m) => m.voter),
            [
                deployments.accounts.voters[0].address,
                deployments.accounts.voters[1].address,
                deployments.accounts.voters[2].address,
            ]
        );
    });
});
