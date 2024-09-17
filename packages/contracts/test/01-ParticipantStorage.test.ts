import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../src/utils/ContractUtils";
import { ParticipantStorage } from "../typechain-types";
import { Deployments } from "./helper/Deployments";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

import { AddressZero } from "@ethersproject/constants";

chai.use(solidity);

describe("Test st for ParticipantStorage", () => {
    const deployments = new Deployments();
    let participantStorage: ParticipantStorage;
    let proposalId: string;

    it("deploy", async () => {
        await deployments.doDeployAll();
        participantStorage = deployments.getContract("ParticipantStorage") as ParticipantStorage;

        expect(await participantStorage.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        await participantStorage.addParticipant(deployments.accounts.voters[0].address);
        expect(await participantStorage.getLength()).to.be.equal(1);

        await participantStorage.addParticipant(deployments.accounts.voters[1].address);
        expect(await participantStorage.getLength()).to.be.equal(2);

        await participantStorage.addParticipant(deployments.accounts.voters[2].address);
        expect(await participantStorage.getLength()).to.be.equal(3);
    });

    it("getParticipant", async () => {
        expect(await participantStorage.getParticipant(0)).to.be.equal(deployments.accounts.voters[0].address);
        expect(await participantStorage.getParticipant(1)).to.be.equal(deployments.accounts.voters[1].address);
        expect(await participantStorage.getParticipant(2)).to.be.equal(deployments.accounts.voters[2].address);
        expect(await participantStorage.getParticipant(3)).to.be.equal(AddressZero);
        expect(await participantStorage.getParticipant(4)).to.be.equal(AddressZero);
    });

    it("removeParticipant", async () => {
        await participantStorage.removeParticipant(deployments.accounts.voters[0].address);
        expect(await participantStorage.getLength()).to.be.equal(2);

        await participantStorage.removeParticipant(deployments.accounts.voters[1].address);
        expect(await participantStorage.getLength()).to.be.equal(1);

        await participantStorage.removeParticipant(deployments.accounts.voters[2].address);
        expect(await participantStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        proposalId = ContractUtils.getRandomId();
        expect(await participantStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
    });

    it("createParticipantPackage", async () => {
        await participantStorage.addParticipant(deployments.accounts.voters[3].address);
        expect(await participantStorage.getLength()).to.be.equal(1);

        await participantStorage.addParticipant(deployments.accounts.voters[4].address);
        expect(await participantStorage.getLength()).to.be.equal(2);

        await participantStorage.addParticipant(deployments.accounts.voters[5].address);
        expect(await participantStorage.getLength()).to.be.equal(3);

        await participantStorage.createParticipantPackage(proposalId);
        expect(await participantStorage.isAvailableProposalId(proposalId)).to.be.equal(false);
    });

    it("getLengthOfProposal", async () => {
        expect(await participantStorage.getLengthOfProposal(proposalId)).to.be.equal(3);
    });

    it("getItemOfProposal", async () => {
        expect(await participantStorage.getItemOfProposal(proposalId, 0)).to.be.equal(
            deployments.accounts.voters[3].address
        );
        expect(await participantStorage.getItemOfProposal(proposalId, 1)).to.be.equal(
            deployments.accounts.voters[4].address
        );
        expect(await participantStorage.getItemOfProposal(proposalId, 2)).to.be.equal(
            deployments.accounts.voters[5].address
        );
        expect(await participantStorage.getItemOfProposal(proposalId, 3)).to.be.equal(AddressZero);
    });

    it("isParticipantOfProposal", async () => {
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[3].address)
        ).to.be.equal(true);
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[4].address)
        ).to.be.equal(true);
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[5].address)
        ).to.be.equal(true);
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[0].address)
        ).to.be.equal(false);
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[1].address)
        ).to.be.equal(false);
        expect(
            await participantStorage.isParticipantOfProposal(proposalId, deployments.accounts.voters[2].address)
        ).to.be.equal(false);
    });

    it("not exist proposal", async () => {
        const notExistProposalId = ContractUtils.getRandomId();
        expect(await participantStorage.getLengthOfProposal(notExistProposalId)).to.be.equal(0);
        expect(await participantStorage.getItemOfProposal(notExistProposalId, 0)).to.be.equal(AddressZero);
        expect(
            await participantStorage.isParticipantOfProposal(notExistProposalId, deployments.accounts.voters[3].address)
        ).to.be.equal(false);
    });
});
