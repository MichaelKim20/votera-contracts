import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { Amount } from "../src/utils/Amount";
import { ContractUtils } from "../src/utils/ContractUtils";
import { ProposalStorage } from "../typechain-types";
import { Deployments } from "./helper/Deployments";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

import { HashZero } from "@ethersproject/constants";

chai.use(solidity);

describe("Test st for ProposalStorage", () => {
    const deployments = new Deployments();
    let proposalStorage: ProposalStorage;
    const proposalCreateData = {
        proposalType: 1,
        proposer: deployments.accounts.users[0].address,
        title: "proposal",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        beginAssess: ContractUtils.getTimeStamp() + 86400 * 5,
        endAssess: ContractUtils.getTimeStamp() + 86400 * (5 + 7),
        beginVote: ContractUtils.getTimeStamp() + 86400 * (5 + 7),
        endVote: ContractUtils.getTimeStamp() + 86400 * (5 + 7 + 14),
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;

        expect(await proposalStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
    });

    it("createProposal", async () => {
        await proposalStorage.createProposal(proposalCreateData);
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await proposalStorage.getLength()).to.be.equal(1);
    });

    it("getItemOfProposal", async () => {
        expect((await proposalStorage.getItemById(proposalCreateData.proposalId)).proposalId).to.be.equal(
            proposalCreateData.proposalId
        );
    });

    it("getItemByIndex", async () => {
        expect((await proposalStorage.getItemByIndex(0)).proposalId).to.be.equal(proposalCreateData.proposalId);
    });

    it("not exists item", async () => {
        const notExistId = ContractUtils.getRandomId();
        expect((await proposalStorage.getItemById(notExistId)).proposalId).to.be.equal(HashZero);
        const notExistIndex = (await proposalStorage.getLength()).toNumber() + 1;
        expect((await proposalStorage.getItemByIndex(notExistIndex)).proposalId).to.be.equal(HashZero);
    });
});
