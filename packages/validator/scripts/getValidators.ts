import "@nomiclabs/hardhat-ethers";
import axios from "axios";
import * as hre from "hardhat";
import { AgoraDepositContract } from "../typechain-types";

interface IVoter {
    voterAddress: string;
    validatorKey: string;
}

async function getDepositContract(): Promise<AgoraDepositContract> {
    const factory = await hre.ethers.getContractFactory("AgoraDepositContract");
    return factory
        .attach("0xC26Dd0f6e94afE288a2dd5D300F4dDaA0D93D9CB")
        .connect(hre.ethers.provider) as AgoraDepositContract;
}

async function main() {
    const client = axios.create();
    const response = await client.get("https://sync.mainnet.bosagora.org/eth/v1/beacon/states/head/validators");

    const contract = await getDepositContract();
    const votes: IVoter[] = [];
    const validators = response.data.data;
    for (const elem of validators) {
        if (elem.status === "active_ongoing") {
            const validatorKey = elem.validator.pubkey;
            const voterAddress = await contract.voterOf(validatorKey);
            votes.push({
                voterAddress,
                validatorKey,
            });
        }
    }

    console.log(`Count: ${votes.length}`);
    console.log(`pubkeys: ${JSON.stringify(votes)}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
