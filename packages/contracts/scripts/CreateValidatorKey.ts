// tslint:disable-next-line:no-implicit-dependencies
import { randomBytes } from "@ethersproject/random";
import { ContractUtils } from "../src/utils/ContractUtils";

import * as fs from "fs";

async function main() {
    const values = [];
    const voters: any = JSON.parse(fs.readFileSync("./test/data/votes.json", "utf8"));
    for (const voter of voters) {
        voter.validatorKey = ContractUtils.BufferToString(Buffer.from(randomBytes(48)));
    }
    console.log(JSON.stringify(voters, null, 2));
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
