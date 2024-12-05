import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";

import { Config } from "../src/common/Config";
import { FakerAPIServer } from "./helper/FakerAPIServer";

import chai, { expect } from "chai";
import { solidity } from "ethereum-waffle";

import URI from "urijs";
import { URL } from "url";

import { TestClient } from "./helper/TestClient";
import path from "path";

import * as assert from "assert";
import fs from "fs";

chai.use(solidity);

interface IVoterData {
    privateKey: string;
    address: string;
    validatorKey: string;
}

describe("Test of Server", function () {
    this.timeout(1000 * 60 * 5);

    const config = new Config();
    config.readFromFile(path.resolve(process.cwd(), "config", "config_test.yaml"));

    let client: TestClient;
    let server: FakerAPIServer;
    let serverURL: URL;

    const voters: IVoterData[] = JSON.parse(fs.readFileSync("./test/helper/votes.json", "utf8"));

    context("Test token & point relay endpoints", () => {
        before("Create Faker Server", async () => {
            serverURL = new URL(config.setting.CLNodeURL);
            server = new FakerAPIServer(serverURL.port);
            client = new TestClient();
        });

        before("Start TestServer", async () => {
            await server.start();
        });

        after("Stop TestServer", async () => {
            await server.stop();
        });

        it("Add 1", async () => {
            server.addValidator(voters[0].validatorKey);
        });

        it("Check 1", async () => {
            const response = await client.get(
                URI(config.setting.CLNodeURL).directory("/eth/v1/beacon/states/head").filename("validators").toString()
            );
            const validator_recodes: any[] = response.data.data;
            const validators: string[] = validator_recodes
                .filter((m) => m.status === "active_ongoing")
                .map((m) => m.validator.pubkey);
            assert.deepStrictEqual(validators, [voters[0].validatorKey]);
        });

        it("Add 2", async () => {
            server.addValidator(voters[1].validatorKey);
        });

        it("Check 2", async () => {
            const response = await client.get(
                URI(config.setting.CLNodeURL).directory("/eth/v1/beacon/states/head").filename("validators").toString()
            );
            const validator_recodes: any[] = response.data.data;
            const validators: string[] = validator_recodes
                .filter((m) => m.status === "active_ongoing")
                .map((m) => m.validator.pubkey);
            assert.deepStrictEqual(validators, [voters[0].validatorKey, voters[1].validatorKey]);
        });

        it("Add 3", async () => {
            server.addValidator(voters[2].validatorKey);
        });

        it("Check 3", async () => {
            const response = await client.get(
                URI(config.setting.CLNodeURL).directory("/eth/v1/beacon/states/head").filename("validators").toString()
            );
            const validator_recodes: any[] = response.data.data;
            const validators: string[] = validator_recodes
                .filter((m) => m.status === "active_ongoing")
                .map((m) => m.validator.pubkey);
            assert.deepStrictEqual(validators, [
                voters[0].validatorKey,
                voters[1].validatorKey,
                voters[2].validatorKey,
            ]);
        });

        it("Remove", async () => {
            server.removeValidator(voters[1].validatorKey);
        });

        it("Check 4", async () => {
            const response = await client.get(
                URI(config.setting.CLNodeURL).directory("/eth/v1/beacon/states/head").filename("validators").toString()
            );
            const validator_recodes: any[] = response.data.data;
            const validators: string[] = validator_recodes
                .filter((m) => m.status === "active_ongoing")
                .map((m) => m.validator.pubkey);
            assert.deepStrictEqual(validators, [voters[0].validatorKey, voters[2].validatorKey]);
        });
    });
});
