import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import { ReceptionController } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

describe("Test for ReceptionController", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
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
        {
            proposalType: 1,
            proposer: deployments.accounts.users[1].address,
            title: "proposal2",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: Amount.make(1000000, 18).value,
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
        },
        {
            proposalType: 1,
            proposer: deployments.accounts.users[2].address,
            title: "proposal3",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: Amount.make(1000000, 18).value,
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
        },
    ];

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("createProposal", async () => {
        await receptionController.connect(deployments.accounts.owner).addProposal(proposalCreateData[0]);
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("getVoterByIndex", async () => {
        expect((await receptionController.getProposalById(proposalCreateData[0].proposalId)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("getProposalByIndex", async () => {
        expect((await receptionController.getProposalByIndex(0)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("not exists item", async () => {
        const notExistId = ContractUtils.getRandomId();
        await expect(receptionController.getProposalById(notExistId)).to.be.revertedWith("E1001");
        const notExistIndex = (await receptionController.getLength()).toNumber() + 1;
        await expect(receptionController.getProposalByIndex(notExistIndex)).to.be.revertedWith("E1002");
    });

    it("createProposal others", async () => {
        await receptionController.connect(deployments.accounts.owner).addProposal(proposalCreateData[1]);
        expect(await receptionController.isAvailableProposalId(proposalCreateData[1].proposalId)).to.be.equal(false);
        await receptionController.connect(deployments.accounts.owner).addProposal(proposalCreateData[2]);
        expect(await receptionController.isAvailableProposalId(proposalCreateData[2].proposalId)).to.be.equal(false);
    });

    it("getProposalList", async () => {
        expect((await receptionController.getProposalList(0, 1)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[0].title,
        ]);
        expect((await receptionController.getProposalList(0, 2)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 2)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 3)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 3)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 4)).map((m) => m.title)).to.have.all.members([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
    });
});
