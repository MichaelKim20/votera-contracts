import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ProposalType, SortType, SystemProposalType } from "../../src/types";
import { Amount } from "../../src/utils/Amount";
import { ContractUtils } from "../../src/utils/ContractUtils";
import {
    AddressStorage,
    EvaluatorManager,
    ParticipantManager,
    ReceptionControllerV2,
    VoteControllerV2,
} from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import { BigNumber } from "@ethersproject/bignumber";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
chai.use(solidity);

// tslint:disable-next-line:only-arrow-functions
describe("Test for VoteController", function () {
    this.timeout(1000 * 60 * 5);
    const deployments = new Deployments();
    let receptionController: ReceptionControllerV2;
    let voteController: VoteControllerV2;
    let participantManager: ParticipantManager;
    let evaluatorManager: EvaluatorManager;
    let addressStorage: AddressStorage;

    const proposalCreateData = [
        {
            proposalType: ProposalType.SYSTEM,
            proposer: deployments.accounts.voters[0].address,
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
    ];

    it("deploy", async () => {
        await deployments.doDeployAll();
        receptionController = deployments.getContract("ReceptionController") as ReceptionControllerV2;
        voteController = deployments.getContract("VoteController") as VoteControllerV2;
        participantManager = deployments.getContract("ParticipantManager") as ParticipantManager;
        evaluatorManager = deployments.getContract("EvaluatorManager") as EvaluatorManager;
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;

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

    it("addEvaluator", async () => {
        const size = 24;
        for (let idx = 0; idx < deployments.accounts.evaluators.length; idx += size) {
            await evaluatorManager
                .connect(deployments.accounts.deployer)
                .addMembers(deployments.accounts.evaluators.slice(idx, idx + size).map((m) => m.address));
        }
    });

    it("Pause and Unpause", async () => {
        // Pause the contract
        await addressStorage.connect(deployments.accounts.deployer).pause();

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });

    it("createProposal", async () => {
        const fee = proposalCreateData[0].fundAmount.div(1000);
        expect(await receptionController.isAvailableProposalId(proposalCreateData[0].proposalId)).to.be.equal(true);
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
    });

    it("getLength", async () => {
        expect(await receptionController.getLength()).to.be.equal(1);
    });

    it("getVoterLength", async () => {
        expect(await voteController.getVoterLength(proposalCreateData[0].proposalId)).to.be.equal(
            deployments.accounts.voters.length
        );
    });

    it("getVoterByIndex", async () => {
        expect(await voteController.getVoterByIndex(proposalCreateData[0].proposalId, 0, SortType.ASC)).to.be.equal(
            deployments.accounts.voters[0].address
        );
        expect(await voteController.getVoterByIndex(proposalCreateData[0].proposalId, 1, SortType.ASC)).to.be.equal(
            deployments.accounts.voters[1].address
        );
        expect(await voteController.getVoterByIndex(proposalCreateData[0].proposalId, 2, SortType.ASC)).to.be.equal(
            deployments.accounts.voters[2].address
        );
    });

    it("getVoterList", async () => {
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 0, 1, SortType.ASC)
        ).to.be.deep.equal([deployments.accounts.voters[0].address]);
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 0, 2, SortType.ASC)
        ).to.be.deep.equal([deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]);
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 1, 2, SortType.ASC)
        ).to.be.deep.equal([deployments.accounts.voters[1].address]);
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 1, 3, SortType.ASC)
        ).to.be.deep.equal([deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]);
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 0, 3, SortType.ASC)
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);
        expect(
            await voteController.getVoterList(proposalCreateData[0].proposalId, 0, 4, SortType.ASC)
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
            deployments.accounts.voters[3].address,
        ]);
    });

    it("isVoter", async () => {
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.voters[3].address)
        ).to.be.equal(true);
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.voters[4].address)
        ).to.be.equal(true);
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.voters[5].address)
        ).to.be.equal(true);
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.users[0].address)
        ).to.be.equal(false);
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.users[1].address)
        ).to.be.equal(false);
        expect(
            await voteController.isVoter(proposalCreateData[0].proposalId, deployments.accounts.users[2].address)
        ).to.be.equal(false);
    });

    it("postBallot", async () => {
        await voteController.connect(deployments.accounts.voters[0]).postBallot(proposalCreateData[0].proposalId, 0);
        await voteController.connect(deployments.accounts.voters[1]).postBallot(proposalCreateData[0].proposalId, 1);
        await voteController.connect(deployments.accounts.voters[2]).postBallot(proposalCreateData[0].proposalId, 2);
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

        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[0].address))
                .choice
        ).to.be.equal(0);
        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[1].address))
                .choice
        ).to.be.equal(1);
        expect(
            (await voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[2].address))
                .choice
        ).to.be.equal(2);
    });

    it("getVoteSummary", async () => {
        expect(
            (await voteController.getVoteSummary(proposalCreateData[0].proposalId)).map((m) => m.toNumber())
        ).to.be.deep.equal([1, 1, 1]);
    });

    it("getBallotLength", async () => {
        expect(await voteController.getBallotLength(proposalCreateData[0].proposalId)).to.be.equal(3);
    });

    it("getBallotList", async () => {
        expect(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 1, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[0].address]);

        expect(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 2, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[0].address, deployments.accounts.voters[1].address]);
        expect(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 1, 3, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([deployments.accounts.voters[1].address, deployments.accounts.voters[2].address]);
        expect(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 3, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);
        expect(
            (await voteController.getBallotList(proposalCreateData[0].proposalId, 0, 4, SortType.ASC)).map(
                (m) => m.voter
            )
        ).to.be.deep.equal([
            deployments.accounts.voters[0].address,
            deployments.accounts.voters[1].address,
            deployments.accounts.voters[2].address,
        ]);
    });

    it("should not allow operations when paused", async () => {
        await addressStorage.connect(deployments.accounts.deployer).pause();

        await expect(
            voteController.connect(deployments.accounts.voters[0]).postBallot(proposalCreateData[0].proposalId, 0)
        ).to.be.revertedWith("1341");

        // Read operations should still work when paused
        await expect(voteController.getBallot(proposalCreateData[0].proposalId, deployments.accounts.voters[0].address))
            .to.not.be.reverted;

        // Unpause for other tests
        await addressStorage.connect(deployments.accounts.deployer).unpause();
    });

    it("should not allow non-owner to pause", async () => {
        await expect(addressStorage.connect(deployments.accounts.voters[0]).pause()).to.be.reverted;
    });
});
