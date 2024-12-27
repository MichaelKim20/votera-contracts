import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, ParticipantStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { SortType, VoteraComponentID } from "../../src/types";
chai.use(solidity);

describe("Test for ParticipantStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let participantStorage: ParticipantStorage;
    let proposalId: string;

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        participantStorage = deployments.getContract("ParticipantStorage") as ParticipantStorage;

        await expect(
            addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address)
        ).to.be.emit(addressStorage, "SetAddress");
        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.deployer.address);
        expect(await addressStorage.getAddress(VoteraComponentID.ASSESSMENT_CONTROLLER)).to.be.equal(
            deployments.accounts.owner.address
        );
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);

        expect(await participantStorage.getLength()).to.be.equal(0);
    });

    it("addParticipant - fail", async () => {
        await expect(
            participantStorage.connect(deployments.accounts.users[0]).addParticipant(deployments.accounts.validators[0])
        ).to.be.revertedWith("1061");
    });

    it("addParticipant", async () => {
        await expect(
            participantStorage.connect(deployments.accounts.owner).addParticipant(deployments.accounts.validators[0])
        )
            .to.be.emit(participantStorage, "AddedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.validators[0].voter,
                validatorKey: deployments.accounts.validators[0].validatorKey,
            });
        expect(await participantStorage.getLength()).to.be.equal(1);
        expect(await participantStorage.voterOf(deployments.accounts.validators[0].validatorKey)).to.be.equal(
            deployments.accounts.validators[0].voter
        );
        expect(await participantStorage.validatorKeyOf(deployments.accounts.validators[0].voter)).to.be.equal(
            deployments.accounts.validators[0].validatorKey
        );

        await expect(
            participantStorage.connect(deployments.accounts.owner).addParticipant(deployments.accounts.validators[1])
        )
            .to.be.emit(participantStorage, "AddedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.validators[1].voter,
                validatorKey: deployments.accounts.validators[1].validatorKey,
            });
        expect(await participantStorage.getLength()).to.be.equal(2);
        expect(await participantStorage.voterOf(deployments.accounts.validators[1].validatorKey)).to.be.equal(
            deployments.accounts.validators[1].voter
        );
        expect(await participantStorage.validatorKeyOf(deployments.accounts.validators[1].voter)).to.be.equal(
            deployments.accounts.validators[1].validatorKey
        );

        await expect(
            await participantStorage
                .connect(deployments.accounts.owner)
                .addParticipant(deployments.accounts.validators[2])
        )
            .to.be.emit(participantStorage, "AddedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.validators[2].voter,
                validatorKey: deployments.accounts.validators[2].validatorKey,
            });
        expect(await participantStorage.getLength()).to.be.equal(3);
        expect(await participantStorage.voterOf(deployments.accounts.validators[2].validatorKey)).to.be.equal(
            deployments.accounts.validators[2].voter
        );
        expect(await participantStorage.validatorKeyOf(deployments.accounts.validators[2].voter)).to.be.equal(
            deployments.accounts.validators[2].validatorKey
        );
    });

    it("getParticipant", async () => {
        expect(await participantStorage.getParticipant(0)).to.be.deep.equal([
            deployments.accounts.validators[0].voter,
            deployments.accounts.validators[0].validatorKey,
        ]);
        expect(await participantStorage.getParticipant(1)).to.be.deep.equal([
            deployments.accounts.validators[1].voter,
            deployments.accounts.validators[1].validatorKey,
        ]);
        expect(await participantStorage.getParticipant(2)).to.be.deep.equal([
            deployments.accounts.validators[2].voter,
            deployments.accounts.validators[2].validatorKey,
        ]);
        await expect(participantStorage.getParticipant(3)).to.be.revertedWith("1102");
        await expect(participantStorage.getParticipant(4)).to.be.revertedWith("1102");
    });

    it("getParticipantList", async () => {
        const expects1 = [deployments.accounts.validators[0]];
        expect(await participantStorage.getParticipantList(0, 1, SortType.ASC)).to.be.deep.equal(
            expects1.map((m) => {
                return [m.voter, m.validatorKey];
            })
        );

        const expects2 = [deployments.accounts.validators[0], deployments.accounts.validators[1]];
        expect(await participantStorage.getParticipantList(0, 2, SortType.ASC)).to.be.deep.equal(
            expects2.map((m) => {
                return [m.voter, m.validatorKey];
            })
        );
        const expects3 = [deployments.accounts.validators[1], deployments.accounts.validators[2]];
        expect(await participantStorage.getParticipantList(1, 3, SortType.ASC)).to.be.deep.equal(
            expects3.map((m) => {
                return [m.voter, m.validatorKey];
            })
        );
        const expects4 = [
            deployments.accounts.validators[0],
            deployments.accounts.validators[1],
            deployments.accounts.validators[2],
        ];
        expect(await participantStorage.getParticipantList(0, 3, SortType.ASC)).to.be.deep.equal(
            expects4.map((m) => {
                return [m.voter, m.validatorKey];
            })
        );
        const expects5 = [
            deployments.accounts.validators[0],
            deployments.accounts.validators[1],
            deployments.accounts.validators[2],
        ];
        expect(await participantStorage.getParticipantList(0, 4, SortType.ASC)).to.be.deep.equal(
            expects5.map((m) => {
                return [m.voter, m.validatorKey];
            })
        );
    });

    it("removeParticipant - fail", async () => {
        await expect(
            participantStorage
                .connect(deployments.accounts.users[0])
                .removeParticipant(deployments.accounts.validators[0].voter)
        ).to.be.revertedWith("1061");
    });

    it("removeParticipant", async () => {
        await expect(
            participantStorage
                .connect(deployments.accounts.owner)
                .removeParticipant(deployments.accounts.validators[0].voter)
        )
            .to.be.emit(participantStorage, "RemovedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.voters[0].address,
            });
        expect(await participantStorage.getLength()).to.be.equal(2);

        await expect(
            participantStorage
                .connect(deployments.accounts.owner)
                .removeParticipant(deployments.accounts.validators[1].voter)
        )
            .to.be.emit(participantStorage, "RemovedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.voters[1].address,
            });
        expect(await participantStorage.getLength()).to.be.equal(1);

        await expect(
            participantStorage
                .connect(deployments.accounts.owner)
                .removeParticipant(deployments.accounts.validators[2].voter)
        )
            .to.be.emit(participantStorage, "RemovedParticipant")
            .withNamedArgs({
                voter: deployments.accounts.voters[2].address,
            });
        expect(await participantStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        proposalId = ContractUtils.getRandomId();
        expect(await participantStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
    });

    it("createParticipant", async () => {
        await participantStorage.connect(deployments.accounts.owner).addParticipant(deployments.accounts.validators[3]);
        expect(await participantStorage.getLength()).to.be.equal(1);

        await participantStorage.connect(deployments.accounts.owner).addParticipant(deployments.accounts.validators[4]);
        expect(await participantStorage.getLength()).to.be.equal(2);

        await participantStorage.connect(deployments.accounts.owner).addParticipant(deployments.accounts.validators[5]);
        expect(await participantStorage.getLength()).to.be.equal(3);

        await participantStorage.connect(deployments.accounts.owner).createParticipant(proposalId);
        expect(await participantStorage.isAvailableProposalId(proposalId)).to.be.equal(false);
    });

    it("getVoterLength", async () => {
        expect(await participantStorage.getVoterLength(proposalId)).to.be.equal(3);
    });

    it("getVoterByIndex", async () => {
        expect(await participantStorage.getVoterByIndex(proposalId, 0, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.validators[3].voter
        );
        expect(await participantStorage.getVoterByIndex(proposalId, 1, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.validators[4].voter
        );
        expect(await participantStorage.getVoterByIndex(proposalId, 2, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.validators[5].voter
        );
        await expect(participantStorage.getVoterByIndex(proposalId, 3, SortType.ASC)).to.be.revertedWith("1102");
    });

    it("getVoterList", async () => {
        expect(await participantStorage.getVoterList(proposalId, 0, 1, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[3].voter,
        ]);

        expect(await participantStorage.getVoterList(proposalId, 0, 2, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[3].voter,
            deployments.accounts.validators[4].voter,
        ]);

        expect(await participantStorage.getVoterList(proposalId, 1, 2, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[4].voter,
        ]);

        expect(await participantStorage.getVoterList(proposalId, 1, 3, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[4].voter,
            deployments.accounts.validators[5].voter,
        ]);

        expect(await participantStorage.getVoterList(proposalId, 0, 3, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[3].voter,
            deployments.accounts.validators[4].voter,
            deployments.accounts.validators[5].voter,
        ]);

        expect(await participantStorage.getVoterList(proposalId, 0, 4, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.validators[3].voter,
            deployments.accounts.validators[4].voter,
            deployments.accounts.validators[5].voter,
        ]);
    });

    it("isVoter", async () => {
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[3].address)).to.be.equal(true);
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[4].address)).to.be.equal(true);
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[5].address)).to.be.equal(true);
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[0].address)).to.be.equal(false);
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[1].address)).to.be.equal(false);
        expect(await participantStorage.isVoter(proposalId, deployments.accounts.voters[2].address)).to.be.equal(false);
    });

    it("not exist proposal", async () => {
        const notExistProposalId = ContractUtils.getRandomId();
        await expect(participantStorage.getVoterLength(notExistProposalId)).to.be.revertedWith("1101");
        await expect(participantStorage.getVoterByIndex(notExistProposalId, 0, SortType.ASC)).to.be.revertedWith(
            "1101"
        );
        await expect(
            participantStorage.isVoter(notExistProposalId, deployments.accounts.voters[3].address)
        ).to.be.revertedWith("1101");
    });
});
