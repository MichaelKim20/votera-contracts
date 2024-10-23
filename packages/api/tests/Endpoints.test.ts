import * as dotenv from "dotenv";
import { Config } from "../src/common/Config";
import { TestClient, TestServer } from "./helper/Utility";

import path from "path";
import { URL } from "url";

dotenv.config({ path: "env/.env" });

describe("Test for ETC", function () {
    this.timeout(1000 * 60 * 5);
    const config = new Config();
    config.readFromFile(path.resolve(process.cwd(), "config", "config_test.yaml"));

    let client: TestClient;
    let server: TestServer;
    let serverURL: URL;

    before("Create Config", async () => {
        client = new TestClient();
    });

    before("Create TestServer", async () => {
        serverURL = new URL(`http://127.0.0.1:${config.server.port}`);

        server = new TestServer(config);
    });

    before("Start TestServer", async () => {
        await server.start();
    });

    after("Stop TestServer", async () => {
        await server.stop();
    });

    it("Register", async () => {
        //
    });
});
