import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { ContractUtils } from "../../src/utils/ContractUtils";
import { AddressStorage, EvaluatorStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { SortType, VoteraComponentID } from "../../src/types";
chai.use(solidity);

describe("Test for EvaluatorStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let evaluatorStorage: EvaluatorStorage;
    let proposalId: string;

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        evaluatorStorage = deployments.getContract("EvaluatorStorage") as EvaluatorStorage;

        await expect(
            addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address)
        ).to.be.emit(addressStorage, "SetAddress");
        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.deployer.address);
        expect(await addressStorage.getAddress(VoteraComponentID.ASSESSMENT_CONTROLLER)).to.be.equal(
            deployments.accounts.owner.address
        );
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.EVALUATOR_MANAGER, deployments.accounts.owner.address);

        expect(await evaluatorStorage.getLength()).to.be.equal(0);
    });

    it("addMember - fail", async () => {
        await expect(
            evaluatorStorage
                .connect(deployments.accounts.users[0])
                .addMember(deployments.accounts.evaluators[0].address)
        ).to.be.revertedWith("1061");
    });

    it("addMember", async () => {
        await expect(
            evaluatorStorage.connect(deployments.accounts.owner).addMember(deployments.accounts.evaluators[0].address)
        )
            .to.be.emit(evaluatorStorage, "AddedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[0].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(1);
        expect(await evaluatorStorage.isMember(deployments.accounts.evaluators[0].address)).to.be.equal(true);

        await expect(
            evaluatorStorage.connect(deployments.accounts.owner).addMember(deployments.accounts.evaluators[1].address)
        )
            .to.be.emit(evaluatorStorage, "AddedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[1].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(2);
        expect(await evaluatorStorage.isMember(deployments.accounts.evaluators[1].address)).to.be.equal(true);

        await expect(
            await evaluatorStorage
                .connect(deployments.accounts.owner)
                .addMember(deployments.accounts.evaluators[2].address)
        )
            .to.be.emit(evaluatorStorage, "AddedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[2].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(3);
        expect(await evaluatorStorage.isMember(deployments.accounts.evaluators[2].address)).to.be.equal(true);
    });

    it("getMember", async () => {
        expect(await evaluatorStorage.getMember(0)).to.be.deep.equal(deployments.accounts.evaluators[0].address);
        expect(await evaluatorStorage.getMember(1)).to.be.deep.equal(deployments.accounts.evaluators[1].address);
        expect(await evaluatorStorage.getMember(2)).to.be.deep.equal(deployments.accounts.evaluators[2].address);
        await expect(evaluatorStorage.getMember(3)).to.be.revertedWith("1102");
        await expect(evaluatorStorage.getMember(4)).to.be.revertedWith("1102");
    });

    it("getMemberList", async () => {
        const expects1 = [deployments.accounts.evaluators[0]];
        expect(await evaluatorStorage.getMemberList(0, 1, SortType.ASC)).to.be.deep.equal(
            expects1.map((m) => {
                return m.address;
            })
        );

        const expects2 = [deployments.accounts.evaluators[0], deployments.accounts.evaluators[1]];
        expect(await evaluatorStorage.getMemberList(0, 2, SortType.ASC)).to.be.deep.equal(
            expects2.map((m) => {
                return m.address;
            })
        );
        const expects3 = [deployments.accounts.evaluators[1], deployments.accounts.evaluators[2]];
        expect(await evaluatorStorage.getMemberList(1, 3, SortType.ASC)).to.be.deep.equal(
            expects3.map((m) => {
                return m.address;
            })
        );
        const expects4 = [
            deployments.accounts.evaluators[0],
            deployments.accounts.evaluators[1],
            deployments.accounts.evaluators[2],
        ];
        expect(await evaluatorStorage.getMemberList(0, 3, SortType.ASC)).to.be.deep.equal(
            expects4.map((m) => {
                return m.address;
            })
        );
        const expects5 = [
            deployments.accounts.evaluators[0],
            deployments.accounts.evaluators[1],
            deployments.accounts.evaluators[2],
        ];
        expect(await evaluatorStorage.getMemberList(0, 4, SortType.ASC)).to.be.deep.equal(
            expects5.map((m) => {
                return m.address;
            })
        );
    });

    it("removeMember - fail", async () => {
        await expect(
            evaluatorStorage
                .connect(deployments.accounts.users[0])
                .removeMember(deployments.accounts.evaluators[0].address)
        ).to.be.revertedWith("1061");
    });

    it("removeMember", async () => {
        await expect(
            evaluatorStorage
                .connect(deployments.accounts.owner)
                .removeMember(deployments.accounts.evaluators[0].address)
        )
            .to.be.emit(evaluatorStorage, "RemovedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[0].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(2);

        await expect(
            evaluatorStorage
                .connect(deployments.accounts.owner)
                .removeMember(deployments.accounts.evaluators[1].address)
        )
            .to.be.emit(evaluatorStorage, "RemovedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[1].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(1);

        await expect(
            evaluatorStorage
                .connect(deployments.accounts.owner)
                .removeMember(deployments.accounts.evaluators[2].address)
        )
            .to.be.emit(evaluatorStorage, "RemovedMember")
            .withNamedArgs({
                member: deployments.accounts.evaluators[2].address,
            });
        expect(await evaluatorStorage.getLength()).to.be.equal(0);
    });

    it("isAvailableProposalId", async () => {
        proposalId = ContractUtils.getRandomId();
        expect(await evaluatorStorage.isAvailableProposalId(proposalId)).to.be.equal(true);
    });

    it("createEvaluator", async () => {
        await evaluatorStorage
            .connect(deployments.accounts.owner)
            .addMember(deployments.accounts.evaluators[3].address);
        expect(await evaluatorStorage.getLength()).to.be.equal(1);

        await evaluatorStorage
            .connect(deployments.accounts.owner)
            .addMember(deployments.accounts.evaluators[4].address);
        expect(await evaluatorStorage.getLength()).to.be.equal(2);

        await evaluatorStorage
            .connect(deployments.accounts.owner)
            .addMember(deployments.accounts.evaluators[5].address);
        expect(await evaluatorStorage.getLength()).to.be.equal(3);

        await evaluatorStorage.connect(deployments.accounts.owner).createEvaluator(proposalId);
        expect(await evaluatorStorage.isAvailableProposalId(proposalId)).to.be.equal(false);
    });

    it("getEvaluatorLength", async () => {
        expect(await evaluatorStorage.getEvaluatorLength(proposalId)).to.be.equal(3);
    });

    it("getEvaluatorByIndex", async () => {
        expect(await evaluatorStorage.getEvaluatorByIndex(proposalId, 0, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.evaluators[3].address
        );
        expect(await evaluatorStorage.getEvaluatorByIndex(proposalId, 1, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.evaluators[4].address
        );
        expect(await evaluatorStorage.getEvaluatorByIndex(proposalId, 2, SortType.ASC)).to.be.deep.equal(
            deployments.accounts.evaluators[5].address
        );
        await expect(evaluatorStorage.getEvaluatorByIndex(proposalId, 3, SortType.ASC)).to.be.revertedWith("1102");
    });

    it("getEvaluatorList", async () => {
        expect(await evaluatorStorage.getEvaluatorList(proposalId, 0, 1, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[3].address,
        ]);

        expect(await evaluatorStorage.getEvaluatorList(proposalId, 0, 2, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[3].address,
            deployments.accounts.evaluators[4].address,
        ]);

        expect(await evaluatorStorage.getEvaluatorList(proposalId, 1, 2, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[4].address,
        ]);

        expect(await evaluatorStorage.getEvaluatorList(proposalId, 1, 3, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[4].address,
            deployments.accounts.evaluators[5].address,
        ]);

        expect(await evaluatorStorage.getEvaluatorList(proposalId, 0, 3, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[3].address,
            deployments.accounts.evaluators[4].address,
            deployments.accounts.evaluators[5].address,
        ]);

        expect(await evaluatorStorage.getEvaluatorList(proposalId, 0, 4, SortType.ASC)).to.be.deep.equal([
            deployments.accounts.evaluators[3].address,
            deployments.accounts.evaluators[4].address,
            deployments.accounts.evaluators[5].address,
        ]);
    });

    it("isEvaluator", async () => {
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[3].address)).to.be.equal(
            true
        );
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[4].address)).to.be.equal(
            true
        );
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[5].address)).to.be.equal(
            true
        );
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[0].address)).to.be.equal(
            false
        );
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[1].address)).to.be.equal(
            false
        );
        expect(await evaluatorStorage.isEvaluator(proposalId, deployments.accounts.evaluators[2].address)).to.be.equal(
            false
        );
    });

    it("not exist proposal", async () => {
        const notExistProposalId = ContractUtils.getRandomId();
        await expect(evaluatorStorage.getEvaluatorLength(notExistProposalId)).to.be.revertedWith("1101");
        await expect(evaluatorStorage.getEvaluatorByIndex(notExistProposalId, 0, SortType.ASC)).to.be.revertedWith(
            "1101"
        );
        await expect(
            evaluatorStorage.isEvaluator(notExistProposalId, deployments.accounts.evaluators[3].address)
        ).to.be.revertedWith("1101");
    });
});
