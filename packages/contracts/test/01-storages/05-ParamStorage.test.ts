import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";

import { VoteraComponentID } from "../../src/types";
import { AddressStorage, ParamStorage } from "../../typechain-types";
import { Deployments } from "./helper/Deployments";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";
import { BigNumber } from "ethers";
chai.use(solidity);

describe("Test for ParamStorage", () => {
    const deployments = new Deployments();
    let addressStorage: AddressStorage;
    let paramStorage: ParamStorage;

    it("deploy", async () => {
        await deployments.doDeployAll();
        addressStorage = deployments.getContract("AddressStorage") as AddressStorage;
        paramStorage = deployments.getContract("ParamStorage") as ParamStorage;

        await addressStorage.setAddress(VoteraComponentID.ASSESSMENT_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.RECEPTION_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.VOTE_CONTROLLER, deployments.accounts.owner.address);
        await addressStorage.setAddress(VoteraComponentID.PARTICIPANT_MANAGER, deployments.accounts.owner.address);
    });

    it("FundProposalFee", async () => {
        await expect(paramStorage.setFundProposalFee(10, 1000))
            .to.be.emit(paramStorage, "SetParam")
            .withNamedArgs({
                name: "FundProposalFee",
                value: BigNumber.from(10),
                multiple: BigNumber.from(1000),
            });
        const paramValue = await paramStorage.getFundProposalFee();
        expect(paramValue.value).to.be.equal(10);
        expect(paramValue.multiple).to.be.equal(1000);
    });

    it("SystemProposalFee", async () => {
        await paramStorage.setSystemProposalFee(BigNumber.from(500).mul(BigNumber.from(10).pow(BigNumber.from(18))), 1);
        const paramValue = await paramStorage.getSystemProposalFee();
        expect(paramValue.value).to.be.equal(BigNumber.from(500).mul(BigNumber.from(10).pow(BigNumber.from(18))));
        expect(paramValue.multiple).to.be.equal(1);
    });

    it("VoteQuorumFactor", async () => {
        await paramStorage.setVoteQuorumFactor(33333, 100000);
        const paramValue = await paramStorage.getVoteQuorumFactor();
        expect(paramValue.value).to.be.equal(33333);
        expect(paramValue.multiple).to.be.equal(100000);
    });

    it("VoterFee", async () => {
        await paramStorage.setVoterFee(1, 1);
        const paramValue = await paramStorage.getVoterFee();
        expect(paramValue.value).to.be.equal(1);
        expect(paramValue.multiple).to.be.equal(1);
    });
});
