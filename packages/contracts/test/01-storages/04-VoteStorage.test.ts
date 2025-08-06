import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalType, SortType, SystemProposalType, VoteraComponentID } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AddressStorage,
    BudgetManager,
    EvaluatorStorage,
    ParamStorage,
    ParticipantStorage,
    ProposalStorage,
    VoteStorage,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

import { ethers } from "hardhat";

describe("Test for VoteStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let proposalStorage: ProposalStorage;
    let voteStorage: VoteStorage;
    let participantStorage: ParticipantStorage;
    let paramStorage: ParamStorage;
    let evaluatorStorage: EvaluatorStorage;
    let budgetManager: BudgetManager;
    const balances: Map<string, BigNumber> = new Map<string, BigNumber>();

    const proposalCreateData = {
        proposalType: ProposalType.SYSTEM,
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
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        voteStorage = deployments.getContract("VoteStorage") as VoteStorage;
        participantStorage = deployments.getContract("ParticipantStorage") as ParticipantStorage;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        evaluatorStorage = deployments.getContract("EvaluatorStorage") as EvaluatorStorage;
        budgetManager = deployments.getContract("BudgetManager") as BudgetManager;

        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.EVALUATOR_MANAGER, deployments.accounts.owner.address);

        expect(await voteStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        expect(await voteStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
    });

    it("addParticipant", async () => {
        for (const validator of deployments.accounts.validators)
            await participantStorage.connect(deployments.accounts.owner).addParticipant(validator);
    });

    it("addEvaluator", async () => {
        for (const evaluator of deployments.accounts.evaluators)
            await evaluatorStorage.connect(deployments.accounts.owner).addMember(evaluator.address);
    });

    it("checkParticipant", async () => {
        expect(await participantStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
        await expect(participantStorage.getVoterLength(proposalCreateData.proposalId)).to.be.revertedWith("1101");
    });

    it("createParticipant", async () => {
        await participantStorage.connect(deployments.accounts.owner).createParticipant(proposalCreateData.proposalId);
    });

    it("store balance of voter", async () => {
        for (const voter of deployments.accounts.voters) {
            const balance = await ethers.provider.getBalance(voter.address);
            balances.set(voter.address, balance);
        }
    });

    it("createProposal", async () => {
        await proposalStorage.connect(deployments.accounts.owner).createProposal(proposalCreateData);
        expect(await proposalStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("createEvaluator", async () => {
        await evaluatorStorage.connect(deployments.accounts.owner).createEvaluator(proposalCreateData.proposalId);
    });

    it("send cost of voting", async () => {
        await budgetManager.connect(deployments.accounts.owner).sendVoteCost(proposalCreateData.proposalId);
    });

    it("check the cost of voting", async () => {
        const vc = await paramStorage.getVoteCost();
        const voteCost = vc.value.div(vc.multiple);
        for (const voter of deployments.accounts.voters) {
            const oldBalance = balances.get(voter.address);
            if (oldBalance !== undefined) {
                const newBalance = await ethers.provider.getBalance(voter.address);
                expect(newBalance).to.be.equal(oldBalance.add(voteCost));
            }
        }
    });

    it("createVote", async () => {
        expect(await voteStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(true);
        await voteStorage.connect(deployments.accounts.owner).createVote(proposalCreateData.proposalId);
        expect(await voteStorage.isAvailableProposalId(proposalCreateData.proposalId)).to.be.equal(false);
    });

    it("getLength", async () => {
        expect(await voteStorage.getLength()).to.be.equal(1);
    });

    it("postBallot", async () => {
        await expect(
            voteStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address, 0)
        )
            .to.be.emit(voteStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                voter: deployments.accounts.voters[0].address,
                choice: 0,
            });
        await expect(
            voteStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address, 1)
        )
            .to.be.emit(voteStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                voter: deployments.accounts.voters[1].address,
                choice: 1,
            });

        await expect(
            await voteStorage
                .connect(deployments.accounts.owner)
                .postBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address, 2)
        )
            .to.be.emit(voteStorage, "PostBallot")
            .withNamedArgs({
                proposalId: proposalCreateData.proposalId,
                voter: deployments.accounts.voters[2].address,
                choice: 2,
            });
    });

    it("getBallot", async () => {
        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address)).voter
        ).to.be.equal(deployments.accounts.voters[0].address);
        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address)).voter
        ).to.be.equal(deployments.accounts.voters[1].address);
        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address)).voter
        ).to.be.equal(deployments.accounts.voters[2].address);

        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[0].address)).choice
        ).to.be.equal(0);
        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[1].address)).choice
        ).to.be.equal(1);
        expect(
            (await voteStorage.getBallot(proposalCreateData.proposalId, deployments.accounts.voters[2].address)).choice
        ).to.be.equal(2);
    });

    it("getVoteSummary", async () => {
        expect(
            (await voteStorage.getVoteSummary(proposalCreateData.proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([1, 1, 1]);
    });

    it("getBallotLength", async () => {
        expect(await voteStorage.getBallotLength(proposalCreateData.proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 1, SortType.ASC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[0].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 2, SortType.ASC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 1, 3, SortType.ASC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 3, SortType.ASC)).map((m) => m.voter)
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 4, SortType.ASC)).map((m) => m.voter)
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);

        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 1, SortType.DSC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[2].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 2, SortType.DSC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[2].address, deployments.accounts.voters[1].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 1, 3, SortType.DSC)).map((m) => m.voter)
        ).to.be.deep.equal([deployments.accounts.voters[1].address, deployments.accounts.voters[0].address]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 3, SortType.DSC)).map((m) => m.voter)
        ).to.be.deep.equal([
            deployments.accounts.voters[2].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[0].address,
        ]);
        expect(
            (await voteStorage.getBallotList(proposalCreateData.proposalId, 0, 4, SortType.DSC)).map((m) => m.voter)
        ).to.be.deep.equal([
            deployments.accounts.voters[2].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[0].address,
        ]);
    });
});
