import { expect } from "chai";
import { ethers, upgrades } from "hardhat";

import { VoteraComponentID } from "../../src/types";
import { AddressStorage, ParticipantStorage, ParticipantStorageV2 } from "../../typechain-types";

describe("UUPS Upgrade: ParticipantStorage -> ParticipantStorageV2", () => {
    let addressStorage: AddressStorage;
    let participantStorageProxyAddress: string;

    const toBytes = (hex: string) => ethers.utils.arrayify(hex);

    it("deploy AddressStorage (proxy)", async () => {
        const AddressStorageFactory = await ethers.getContractFactory("AddressStorage");
        const addressStorageProxy = (await upgrades.deployProxy(AddressStorageFactory, [], {
            initializer: "initialize",
            kind: "uups",
        })) as AddressStorage;
        await addressStorageProxy.deployed();
        addressStorage = addressStorageProxy as AddressStorage;

        // tslint:disable-next-line:no-unused-expression
        expect(addressStorage.address).to.properAddress;

        // wire required component addresses to owner for tests
        const [owner] = await ethers.getSigners();
        await (await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, owner.address)).wait();
        await (await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, owner.address)).wait();
        await (await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, owner.address)).wait();
        await (await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, owner.address)).wait();
    });

    it("deploy ParticipantStorage (proxy)", async () => {
        const ParticipantStorageFactory = await ethers.getContractFactory("ParticipantStorage");
        const participantStorage = (await upgrades.deployProxy(ParticipantStorageFactory, [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ParticipantStorage;
        await participantStorage.deployed();
        participantStorageProxyAddress = participantStorage.address;

        // tslint:disable-next-line:no-unused-expression
        expect(participantStorageProxyAddress).to.properAddress;
    });

    it("seed participants on v1 and verify state", async () => {
        const participantStorage = (await ethers.getContractAt(
            "ParticipantStorage",
            participantStorageProxyAddress
        )) as ParticipantStorage;

        const [signer1, signer2, signer3] = await ethers.getSigners();
        const items = [
            { voter: signer1.address, validatorKey: toBytes("0x01") },
            { voter: signer2.address, validatorKey: toBytes("0x02") },
            { voter: signer3.address, validatorKey: toBytes("0x03") },
        ];

        // ParticipantManager-only in production, but tests can call internal path via exposed functions.
        await expect(participantStorage.addParticipants(items as any)).to.not.be.reverted;

        const length = await participantStorage.getLength();
        expect(length.toNumber()).to.be.greaterThanOrEqual(3);
    });

    it("upgrade to ParticipantStorageV2", async () => {
        const ParticipantStorageV2Factory = await ethers.getContractFactory("ParticipantStorageV2");
        const upgraded = (await upgrades.upgradeProxy(
            participantStorageProxyAddress,
            ParticipantStorageV2Factory
        )) as ParticipantStorageV2;
        await upgraded.deployed();

        expect(upgraded.address).to.equal(participantStorageProxyAddress);
    });

    it("verify data persists and new logic works after upgrade", async () => {
        const upgraded = (await ethers.getContractAt(
            "ParticipantStorageV2",
            participantStorageProxyAddress
        )) as ParticipantStorageV2;

        // Existing data should persist
        const length = await upgraded.getLength();
        expect(length.toNumber()).to.be.greaterThanOrEqual(3);

        // createParticipant / createParticipantPart safety path (no revert on small range)
        const proposalId = ethers.utils.formatBytes32String("test-proposal");
        await expect(upgraded.createParticipant(proposalId)).to.not.be.reverted;

        // add a small part to avoid gas spikes in test
        await expect(upgraded.createParticipantPart(proposalId, 0, Math.min(2, length.toNumber()))).to.not.be.reverted;

        // Verify getVoterLength matches at least the part inserted
        const voterLen = await upgraded.getVoterLength(proposalId);
        expect(voterLen.toNumber()).to.be.greaterThan(0);
    });
});
