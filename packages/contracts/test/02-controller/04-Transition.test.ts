import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { Candidate, ProposalPeriod, ProposalStates, ProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AssessmentController,
    AssessmentStorage,
    CommonsBudget,
    ParamStorage,
    ParticipantManager,
    ProposalStorage,
    ReceptionController,
    VoteController,
    WithdrawalManager,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { time } from "@nomicfoundation/hardhat-network-helpers";

import { BigNumber } from "@ethersproject/bignumber";

import { ethers, upgrades } from "hardhat";

import * as assert from "assert";
import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { IProposalStorage } from "../../typechain-types/contracts/controller/ReceptionController";

chai.use(solidity);

describe("Test for Transition", () => {
    const deployments = new Deployments();
    let receptionController: ReceptionController;
    let assessmentController: AssessmentController;
    let voteController: VoteController;
    let proposalDataStruct: IProposalStorage.ProposalDataStructOutput;
    let participantManager: ParticipantManager;
    let withdrawalManager: WithdrawalManager;
    let paramStorage: ParamStorage;
    let assessmentStorage: AssessmentStorage;
    let proposalStorage: ProposalStorage;
    let commonsBudget: CommonsBudget;
    const balances: Map<string, BigNumber> = new Map<string, BigNumber>();

    const proposalData = {
        proposalType: ProposalType.FUND,
        proposer: deployments.accounts.users[0].address,
        title: "proposal1",
        proposalId: ContractUtils.getRandomId(),
        fundAmount: Amount.make(1000000, 18).value,
        assessmentPeriod: BigNumber.from(7),
        votePeriod: BigNumber.from(14),
        documentId: ContractUtils.getRandomId(),
    };

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionController;
        assessmentController = deployments.getContract("AssessmentController") as AssessmentController;
        voteController = deployments.getContract("VoteController") as VoteController;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        withdrawalManager = deployments.getContract("WithdrawalManager") as WithdrawalManager;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;
        assessmentStorage = deployments.getContract("AssessmentStorage") as AssessmentStorage;
        proposalStorage = deployments.getContract("ProposalStorage") as ProposalStorage;
        commonsBudget = deployments.getContract("CommonsBudget") as CommonsBudget;

        expect(await receptionController.getLength()).to.be.equal(0);
    });

    it("addParticipant", async () => {
        for (const voter of deployments.accounts.voters)
            await participantManager.connect(deployments.accounts.owner).addParticipant(voter.address);
    });

    it("createProposal", async () => {
        const fee = proposalData.fundAmount.div(1000);
        expect(await receptionController.isAvailableProposalId(proposalData.proposalId)).to.be.equal(true);
        await receptionController.connect(deployments.accounts.users[0]).createProposal(proposalData, { value: fee });
        expect(await receptionController.isAvailableProposalId(proposalData.proposalId)).to.be.equal(false);
    });

    it("getStates", async () => {
        expect(await receptionController.getStates(proposalData.proposalId)).to.be.equal(ProposalStates.OPENED);
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("check period", async () => {
        proposalDataStruct = await receptionController.getProposal(proposalData.proposalId);
        expect(proposalDataStruct.endAssess.sub(proposalDataStruct.beginAssess).toNumber()).to.be.equal(
            proposalData.assessmentPeriod.toNumber() * 86400
        );
        expect(proposalDataStruct.endVote.sub(proposalDataStruct.beginVote).toNumber()).to.be.equal(
            proposalData.votePeriod.toNumber() * 86400
        );
    });

    it("postBallot", async () => {
        for (const voter of deployments.accounts.voters) {
            await expect(
                assessmentController.connect(voter).postBallot(proposalData.proposalId, [5, 5, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostBallot");
        }
    });

    it("getSummary", async () => {
        expect(await assessmentController.getBallotLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.voters.length
        );
        const summary = await assessmentController.getSummary(proposalData.proposalId);
        expect(
            (await assessmentController.getSummary(proposalData.proposalId)).map((m) => m.toNumber())
        ).to.have.all.members([
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
        ]);
    });

    it("postBallot", async () => {
        for (const voter of deployments.accounts.voters) {
            await expect(
                assessmentController.connect(voter).postBallot(proposalData.proposalId, [10, 10, 5, 5, 5])
            ).to.be.emit(assessmentStorage, "PostBallot");
        }
    });

    it("getSummary", async () => {
        expect(await assessmentController.getBallotLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.voters.length
        );
        expect(
            (await assessmentController.getSummary(proposalData.proposalId)).map((m) => m.toNumber())
        ).to.have.all.members([
            10 * deployments.accounts.voters.length,
            10 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
            5 * deployments.accounts.voters.length,
        ]);
    });

    it("Increase time to end of assessment - 10", async () => {
        await time.increaseTo(proposalDataStruct.endAssess.toNumber() - 10);
    });

    it("transition", async () => {
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.ASSESSMENT);
        await receptionController.transition(proposalData.proposalId);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.ASSESSMENT);
    });

    it("Increase time to end of assessment + 10", async () => {
        await time.increaseTo(proposalDataStruct.endAssess.toNumber() + 3600);
    });

    it("store balance of voter", async () => {
        for (const voter of deployments.accounts.voters) {
            const balance = await ethers.provider.getBalance(voter.address);
            balances.set(voter.address, balance);
        }
    });

    it("transition", async () => {
        const paramValue = await paramStorage.getVoterFee();
        const voteCost = paramValue.value.div(paramValue.multiple);
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, period: ProposalPeriod.VOTE })
            .emit(commonsBudget, "SentVoteCost")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                amount: voteCost,
                length: deployments.accounts.voters.length,
            });
    });

    it("check the cost of voting", async () => {
        for (const voter of deployments.accounts.voters) {
            const vc = await paramStorage.getVoterFee();
            const voteCost = vc.value.div(vc.multiple);
            const oldBalance = balances.get(voter.address);
            if (oldBalance !== undefined) {
                const newBalance = await ethers.provider.getBalance(voter.address);
                expect(newBalance).to.be.equal(oldBalance.add(voteCost));
            }
        }
    });

    it("postBallot Assessment", async () => {
        for (const voter of deployments.accounts.voters) {
            await voteController.connect(voter).postBallot(proposalData.proposalId, Candidate.YES);
        }
    });

    it("getSummary", async () => {
        assert.deepStrictEqual(
            await voteController.getSummary(proposalData.proposalId),
            [0, deployments.accounts.voters.length, 0].map((m) => BigNumber.from(m))
        );
    });

    it("getBallotLength", async () => {
        expect(await voteController.getBallotLength(proposalData.proposalId)).to.be.equal(
            deployments.accounts.voters.length
        );
    });

    it("Increase time to end of vote - 10", async () => {
        await time.increaseTo(proposalDataStruct.endVote.toNumber() - 10);
    });

    it("transition", async () => {
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.VOTE);
        await receptionController.transition(proposalData.proposalId);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.VOTE);
    });

    it("Increase time to end of vote + 10", async () => {
        await time.increaseTo(proposalDataStruct.endVote.toNumber() + 10);
    });

    it("transition", async () => {
        await expect(receptionController.transition(proposalData.proposalId))
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, period: ProposalPeriod.WITHDRAWAL });
    });

    it("withdrawal", async () => {
        expect(await withdrawalManager.canBeWithdrawn(proposalData.proposalId)).to.be.equal(true);
        const balance1 = await ethers.provider.getBalance(deployments.accounts.users[0].address);
        await expect(withdrawalManager.connect(deployments.accounts.users[0]).withdraw(proposalData.proposalId))
            .to.be.emit(commonsBudget, "Withdrawn")
            .withNamedArgs({
                proposalId: proposalData.proposalId,
                proposer: proposalData.proposer,
                amount: proposalData.fundAmount,
            })
            .to.be.emit(proposalStorage, "UpdatedProposalPeriod")
            .withNamedArgs({ proposalId: proposalData.proposalId, period: ProposalPeriod.FINISHED });
        const balance2 = await ethers.provider.getBalance(deployments.accounts.users[0].address);
        expect(balance1.add(proposalData.fundAmount).sub(balance2).toNumber()).to.be.below(1e18);
    });

    it("getStates", async () => {
        expect(await receptionController.getStates(proposalData.proposalId)).to.be.equal(ProposalStates.CLOSED);
        expect(await receptionController.getPeriod(proposalData.proposalId)).to.be.equal(ProposalPeriod.FINISHED);
    });
});
