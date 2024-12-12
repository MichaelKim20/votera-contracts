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
        for (let idx = 0; idx < 10; idx++) {
            await depositContract.addValidatorInfo(voters[idx].address, voters[idx].validatorKey);
            fakerAPI.addValidator(voters[idx].validatorKey);
        }
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 1", async () => {
        const length = (await participantManagerContract.getLength()).toNumber();
        const rawList = [];
        for (let idx = 0; idx < length; idx += 10) {
            rawList.push(...(await participantManagerContract.getParticipantList(idx, idx + 10, 0)));
        }
        const list = rawList
            .map((m) => {
                return { voter: m.voter, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        const expected = voters
            .slice(0, 10)
            .map((m) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        assert.deepStrictEqual(list, expected);
    });

    it("Add 2", async () => {
        for (let idx = 10; idx < 20; idx++) {
            await depositContract.addValidatorInfo(voters[idx].address, voters[idx].validatorKey);
            fakerAPI.addValidator(voters[idx].validatorKey);
        }
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 2", async () => {
        const length = (await participantManagerContract.getLength()).toNumber();
        const rawList = [];
        for (let idx = 0; idx < length; idx += 10) {
            rawList.push(...(await participantManagerContract.getParticipantList(idx, idx + 10, 0)));
        }
        const list = rawList
            .map((m) => {
                return { voter: m.voter, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        const expected = voters
            .slice(0, 20)
            .map((m) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        assert.deepStrictEqual(list, expected);
    });

    it("Add 3", async () => {
        for (let idx = 20; idx < 30; idx++) {
            await depositContract.addValidatorInfo(voters[idx].address, voters[idx].validatorKey);
            fakerAPI.addValidator(voters[idx].validatorKey);
        }
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 3", async () => {
        const length = (await participantManagerContract.getLength()).toNumber();
        const rawList = [];
        for (let idx = 0; idx < length; idx += 10) {
            rawList.push(...(await participantManagerContract.getParticipantList(idx, idx + 10, 0)));
        }
        const list = rawList
            .map((m) => {
                return { voter: m.voter, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        const expected = voters
            .slice(0, 30)
            .map((m) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        assert.deepStrictEqual(list, expected);
    });

    it("Remove", async () => {
        for (let idx = 10; idx < 20; idx++) {
            fakerAPI.removeValidator(voters[idx].validatorKey);
        }
    });

    it("Waiting...", async () => {
        await ContractUtils.delay(10000);
    });

    it("Check 4", async () => {
        const length = (await participantManagerContract.getLength()).toNumber();
        const rawList = [];
        for (let idx = 0; idx < length; idx += 10) {
            rawList.push(...(await participantManagerContract.getParticipantList(idx, idx + 10, 0)));
        }
        const list = rawList
            .map((m) => {
                return { voter: m.voter, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        const expected = [...voters.slice(0, 10), ...voters.slice(20, 30)]
            .map((m) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            })
            .sort((a, b) => {
                return a.voter.localeCompare(b.voter);
            });
        assert.deepStrictEqual(list, expected);
    });
});
