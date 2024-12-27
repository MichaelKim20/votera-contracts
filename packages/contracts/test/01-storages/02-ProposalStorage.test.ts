import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalPeriod, ProposalType, SortType, SystemProposalType, VoteraComponentID } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, ProposalStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

describe("Test for ProposalStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let proposalStorage: ProposalStorage;
    const proposalCreateData = [
        {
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
        },
        {
            proposalType: ProposalType.FUND,
            proposer: deployments.accounts.users[1].address,
            title: "proposal2",
            description: "This is a sample proposal.\nFor more information, please refer to the document",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: Amount.make(1000000, 18).value,
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
            systemType: SystemProposalType.NORMAL,
            params: [],
        },
        {
            proposalType: ProposalType.FUND,
            proposer: deployments.accounts.users[2].address,
            title: "proposal3",
            description: "This is a sample proposal.\nFor more information, please refer to the document",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: Amount.make(1000000, 18).value,
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
            systemType: SystemProposalType.NORMAL,
            params: [],
        },
    ];

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;

        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);

        expect(await proposalStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("createProposal", async () => {
        await expect(proposalStorage.connect(deployments.accounts.owner).createProposal(proposalCreateData[0]))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({
                proposalId: proposalCreateData[0].proposalId,
                newPeriod: ProposalPeriod.ASSESSMENT,
            });
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await proposalStorage.getLength()).to.be.equal(1);
    });

    it("getProposal", async () => {
        expect((await proposalStorage.getProposal(proposalCreateData[0].proposalId)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("getProposalByIndex", async () => {
        expect((await proposalStorage.getProposalByIndex(0, SortType.ASC)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("not exists item", async () => {
        const notExistId = ContractUtils.getRandomId();
        await expect(proposalStorage.getProposal(notExistId)).to.be.revertedWith("1101");
        const notExistIndex = (await proposalStorage.getLength()).toNumber() + 1;
        await expect(proposalStorage.getProposalByIndex(notExistIndex, SortType.ASC)).to.be.revertedWith("1102");
    });

    it("createProposal others", async () => {
        await proposalStorage.connect(deployments.accounts.owner).createProposal(proposalCreateData[1]);
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData[1].proposalId)).to.be.equal(false);
        await proposalStorage.connect(deployments.accounts.owner).createProposal(proposalCreateData[2]);
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData[2].proposalId)).to.be.equal(false);
    });

    it("getProposalList", async () => {
        expect((await proposalStorage.getProposalList(0, 1, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
        ]);
        expect((await proposalStorage.getProposalList(1, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
        ]);
        expect((await proposalStorage.getProposalList(1, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 4, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);

        expect((await proposalStorage.getProposalList(0, 1, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[2].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 2, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[2].title,
            proposalCreateData[1].title,
        ]);
        expect((await proposalStorage.getProposalList(1, 2, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
        ]);
        expect((await proposalStorage.getProposalList(1, 3, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
            proposalCreateData[0].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 3, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[2].title,
            proposalCreateData[1].title,
            proposalCreateData[0].title,
        ]);
        expect((await proposalStorage.getProposalList(0, 4, SortType.DSC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[2].title,
            proposalCreateData[1].title,
            proposalCreateData[0].title,
        ]);
    });
});
