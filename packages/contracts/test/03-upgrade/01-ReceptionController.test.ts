import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalType, SortType, SystemProposalType } from "../../src/types";
import { Amount, BOACoin } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AddressStorage,
    BudgetManager,
    IssuedContract,
    ParticipantManager,
    ReceptionControllerV2,
    VoteControllerV2,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { ethers } from "hardhat";
chai.use(solidity);

describe("Test for ReceptionController - Business proposal ", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let budgetManager: BudgetManager;
    let issuedContract: IssuedContract;
    let participantManager: ParticipantManager;
    let addressStorage: AddressStorage;
    let voteController: VoteControllerV2;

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
        receptionController = deployments.getContract("ReceptionController") as ReceptionControllerV2;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
        issuedContract = deployments.getContract("IssuedContract") as IssuedContract;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        voteController = deployments.getContract("VoteController") as VoteControllerV2;
        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`Adding participant validator ${page + 1}/${maxPage}...`);
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
            page++;
        }
    });

    it("Pause and Unpause", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });

    it("createProposal - insufficient", async () => {
        const fee = proposalCreateData[0].fundAmount.div(1000).sub(BOACoin.make(1).value);
        await expect(
            receptionController
                .connect(deployments.accounts.voters[0])
                .createProposal(proposalCreateData[0], { value: fee })
        ).to.be.revertedWith("1301");
    });

    it("createProposal", async () => {
        const balance1 = await ethers.provider.getBalance(issuedContract.address);

        const fee = proposalCreateData[0].fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[0], { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);

        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`createParticipantPart: ${page + 1}/${maxPage}...`);
            await receptionController
                .connect(deployments.accounts.voters[0])
                .createParticipantPart(
                    proposalCreateData[0].proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }

        const balance2 = await ethers.provider.getBalance(issuedContract.address);
        expect(balance2).to.be.equal(balance1.add(fee));
        const balance3 = await ethers.provider.getBalance(budgetManager.address);
        expect(balance3).to.be.equal(BigNumber.from(0));
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("getVoterByIndex", async () => {
        expect((await receptionController.getProposal(proposalCreateData[0].proposalId)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("getProposalByIndex", async () => {
        expect((await receptionController.getProposalByIndex(0, SortType.ASC)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("not exists item", async () => {
        const notExistId = ContractUtils.getRandomId();
        await expect(receptionController.getProposal(notExistId)).to.be.revertedWith("1101");
        const notExistIndex = (await receptionController.getLength()).toNumber() + 1;
        await expect(receptionController.getProposalByIndex(notExistIndex, SortType.ASC)).to.be.revertedWith("1102");
    });

    it("createProposal others", async () => {
        const fee1 = proposalCreateData[1].fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[1], { value: fee1 });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[1].proposalId)).to.be.equal(false);
        const fee2 = proposalCreateData[2].fundAmount.div(1000);
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[2], { value: fee2 });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[2].proposalId)).to.be.equal(false);
    });

    it("getProposalList", async () => {
        expect((await receptionController.getProposalList(0, 1, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
        ]);
        expect((await receptionController.getProposalList(0, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 4, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
    });

    it("should not allow operations when paused", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        const fee = proposalCreateData[0].fundAmount.div(1000);
        await expect(
            receptionController
                .connect(deployments.accounts.voters[0])
                .createProposal(proposalCreateData[0], { value: fee })
        ).to.be.revertedWith("1341"); // System paused

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });
});

describe("Test for ReceptionController - System proposal ", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let budgetManager: BudgetManager;
    let issuedContract: IssuedContract;
    let participantManager: ParticipantManager;
    let addressStorage: AddressStorage;
    let voteController: VoteControllerV2;

    const proposalCreateData = [
        {
            proposalType: ProposalType.SYSTEM,
            proposer: deployments.accounts.users[0].address,
            title: "proposal1",
            description: "This is a sample proposal.\nFor more information, please refer to the document",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: BigNumber.from(0),
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
            systemType: SystemProposalType.NORMAL,
            params: [],
        },
        {
            proposalType: ProposalType.SYSTEM,
            proposer: deployments.accounts.users[1].address,
            title: "proposal2",
            description: "This is a sample proposal.\nFor more information, please refer to the document",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: BigNumber.from(0),
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
            systemType: SystemProposalType.NORMAL,
            params: [],
        },
        {
            proposalType: ProposalType.SYSTEM,
            proposer: deployments.accounts.users[2].address,
            title: "proposal3",
            description: "This is a sample proposal.\nFor more information, please refer to the document",
            proposalId: ContractUtils.getRandomId(),
            fundAmount: BigNumber.from(0),
            assessmentPeriod: BigNumber.from(7),
            votePeriod: BigNumber.from(14),
            documentId: ContractUtils.getRandomId(),
            systemType: SystemProposalType.NORMAL,
            params: [],
        },
    ];

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionControllerV2;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;
        issuedContract = deployments.getContract("IssuedContract") as IssuedContract;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        voteController = deployments.getContract("VoteController") as VoteControllerV2;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`Adding participant validator ${page + 1}/${maxPage}...`);
            await participantManager
                .connect(deployments.accounts.deployer)
                .addParticipants(deployments.accounts.validators.slice(idx, idx + size));
            page++;
        }
    });

    it("Pause and Unpause", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });

    it("createProposal - insufficient", async () => {
        const fee = BOACoin.make(99).value;
        await expect(
            receptionController
                .connect(deployments.accounts.voters[0])
                .createProposal(proposalCreateData[0], { value: fee })
        ).to.be.revertedWith("1301");
    });

    it("createProposal", async () => {
        const balance1 = await ethers.provider.getBalance(issuedContract.address);

        const fee = BOACoin.make(100).value;
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[0], { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(false);

        const size = 30;
        let page = 0;
        const maxPage = Math.round(Math.ceil(deployments.accounts.validators.length / size));
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`createParticipantPart: ${page + 1}/${maxPage}...`);
            await receptionController
                .connect(deployments.accounts.voters[0])
                .createParticipantPart(
                    proposalCreateData[0].proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }

        page = 0;
        for (let idx = 0; idx < deployments.accounts.validators.length; idx += size) {
            console.log(`sendVoteCostPart: ${page + 1}/${maxPage}...`);
            await voteController
                .connect(deployments.accounts.owner)
                .sendVoteCostPart(
                    proposalCreateData[0].proposalId,
                    idx,
                    Math.min(idx + size, deployments.accounts.validators.length)
                );
            page++;
        }

        const voteCost = BOACoin.make(0.005).value.mul(deployments.accounts.voters.length);
        const balance2 = await ethers.provider.getBalance(issuedContract.address);
        expect(balance2).to.be.equal(balance1.add(fee).sub(voteCost));
        const balance3 = await ethers.provider.getBalance(budgetManager.address);
        expect(balance3).to.be.equal(BigNumber.from(0));
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("getVoterByIndex", async () => {
        expect((await receptionController.getProposal(proposalCreateData[0].proposalId)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("getProposalByIndex", async () => {
        expect((await receptionController.getProposalByIndex(0, SortType.ASC)).proposalId).to.be.equal(
            proposalCreateData[0].proposalId
        );
    });

    it("not exists item", async () => {
        const notExistId = ContractUtils.getRandomId();
        await expect(receptionController.getProposal(notExistId)).to.be.revertedWith("1101");
        const notExistIndex = (await receptionController.getLength()).toNumber() + 1;
        await expect(receptionController.getProposalByIndex(notExistIndex, SortType.ASC)).to.be.revertedWith("1102");
    });

    it("createProposal others", async () => {
        const fee1 = BOACoin.make(100).value;
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[1], { value: fee1 });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[1].proposalId)).to.be.equal(false);
        const fee2 = BOACoin.make(100).value;
        await receptionController
            .connect(deployments.accounts.voters[0])
            .createProposal(proposalCreateData[2], { value: fee2 });
        expect(await receptionController.isAvailableProposalId(proposalCreateData[2].proposalId)).to.be.equal(false);
    });

    it("getProposalList", async () => {
        expect((await receptionController.getProposalList(0, 1, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
        ]);
        expect((await receptionController.getProposalList(0, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 2, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
        ]);
        expect((await receptionController.getProposalList(1, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 3, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
        expect((await receptionController.getProposalList(0, 4, SortType.ASC)).map((m) => m.title)).to.be.deep.equal([
            proposalCreateData[0].title,
            proposalCreateData[1].title,
            proposalCreateData[2].title,
        ]);
    });

    it("should not allow operations when paused", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        const fee = proposalCreateData[0].fundAmount.div(1000);
        await expect(
            receptionController
                .connect(deployments.accounts.voters[0])
                .createProposal(proposalCreateData[0], { value: fee })
        ).to.be.revertedWith("1341"); // System paused

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });
});
