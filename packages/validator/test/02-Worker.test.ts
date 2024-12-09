import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";

import { Config } from "../src/common/Config";
import { FakerAPIServer } from "./helper/FakerAPIServer";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

import { URL } from "url";

import { TestClient } from "./helper/TestClient";
import path from "path";

import * as assert from "assert";
import fs from "fs";
import { Deployments } from "./helper/Deployments";
import { ParticipantManager, TestDepositContract } from "../typechain-types";
import { ContractManager } from "../src/contract/ContractManager";
import { DefaultServer } from "../src/DefaultServer";
import { Scheduler } from "../src/scheduler/Scheduler";
import { WatchScheduler } from "../src/scheduler/WatchScheduler";
import { ContractUtils } from "../src/utils/ContractUtils";

chai.use(solidity);

interface IVoterData {
    privateKey: string;
    address: string;
    validatorKey: string;
}

describe("Test of Server", function () {
    this.timeout(1000 * 60 * 5);
    let deployments: Deployments;
    let depositContract: TestDepositContract;
    let participantManagerContract: ParticipantManager;

    const config = new Config();
    config.readFromFile(path.resolve(process.cwd(), "config", "config_test.yaml"));

    let client: TestClient;
    let fakerAPI: FakerAPIServer;
    let serverURL: URL;
    let worker: DefaultServer;

    const voters: IVoterData[] = JSON.parse(fs.readFileSync("./test/data/votes.json", "utf8"));

    before("deploy", async () => {
        deployments = new Deployments();
        await deployments.doDeployAll();
        depositContract = deployments.getContract("DepositContract") as TestDepositContract;
        participantManagerContract = deployments.getContract("ParticipantManager") as ParticipantManager;
        config.contracts.participantAddress = participantManagerContract.address;
        config.contracts.depositAddress = depositContract.address;
        config.setting.CLNodeURL = "http://127.0.0.1:9990";
    });

    before("Create Faker Server", async () => {
        console.log("Create Faker Server");
        serverURL = new URL(config.setting.CLNodeURL);
        fakerAPI = new FakerAPIServer(serverURL.port);
        client = new TestClient();
    });

    before("Start Faker API", async () => {
        console.log("Start Faker API");
        await fakerAPI.start();
    });

    after("Stop Faker API", async () => {
        console.log("Stop Faker API");
        await fakerAPI.stop();
    });

    before("Start Worker", async () => {
        console.log("Start Worker");
        const schedulers: Scheduler[] = [];
        if (config.scheduler.enable) {
            const scheduler = config.scheduler.getScheduler("watch");
            if (scheduler && scheduler.enable) {
                schedulers.push(new WatchScheduler(scheduler.expression));
            }
        }
        const contractManager = new ContractManager(config);
        await contractManager.attach();
        worker = new DefaultServer(config, contractManager, schedulers);
        await worker.start();
    });

    after("Stop Worker", async () => {
        console.log("Stop Worker");
        await worker.stop();
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(5000);
    });

    it("Add 1", async () => {
        await depositContract.addValidatorInfo(voters[0].address, voters[0].validatorKey);
        fakerAPI.addValidator(voters[0].validatorKey);
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 1", async () => {
        const length = await participantManagerContract.getLength();
        const list = (await participantManagerContract.getParticipantList(0, length, 0)).map((m) => {
            return { voter: m.voter, validatorKey: m.validatorKey };
        });
        const expected = voters.slice(0, 1).map((m) => {
            return { voter: m.address, validatorKey: m.validatorKey };
        });
        assert.deepStrictEqual(list, expected);
    });

    it("Add 2", async () => {
        await depositContract.addValidatorInfo(voters[1].address, voters[1].validatorKey);
        fakerAPI.addValidator(voters[1].validatorKey);
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 2", async () => {
        const length = await participantManagerContract.getLength();
        const list = (await participantManagerContract.getParticipantList(0, length, 0)).map((m) => {
            return { voter: m.voter, validatorKey: m.validatorKey };
        });
        const expected = voters.slice(0, 2).map((m) => {
            return { voter: m.address, validatorKey: m.validatorKey };
        });
        assert.deepStrictEqual(list, expected);
    });

    it("Add 3", async () => {
        await depositContract.addValidatorInfo(voters[2].address, voters[2].validatorKey);
        fakerAPI.addValidator(voters[2].validatorKey);
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 3", async () => {
        const length = await participantManagerContract.getLength();
        const list = (await participantManagerContract.getParticipantList(0, length, 0)).map((m) => {
            return { voter: m.voter, validatorKey: m.validatorKey };
        });
        const expected = voters.slice(0, 3).map((m) => {
            return { voter: m.address, validatorKey: m.validatorKey };
        });
        assert.deepStrictEqual(list, expected);
    });

    it("Remove", async () => {
        fakerAPI.removeValidator(voters[1].validatorKey);
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 4", async () => {
        const length = await participantManagerContract.getLength();
        const list = (await participantManagerContract.getParticipantList(0, length, 0)).map((m) => {
            return { voter: m.voter, validatorKey: m.validatorKey };
        });
        const expected = [voters[0], voters[2]].map((m) => {
            return { voter: m.address, validatorKey: m.validatorKey };
        });
        assert.deepStrictEqual(list, expected);
    });
});
