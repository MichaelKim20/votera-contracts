import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";
import "@typechain/hardhat";

import * as dotenv from "dotenv";

dotenv.config({ path: "env/.env" });

// tslint:disable-next-line:no-var-requires
const secureEnv = require("secure-env");
import extend from "extend";

import { HardhatAccount } from "./src/HardhatAccount";

function getAccounts() {
    if (HardhatAccount.keys.length !== 0) return HardhatAccount.keys;
    console.log(`Wallet file name: ${process.env.WALLET_ENV}`);
    process.env = extend(
        true,
        process.env,
        secureEnv({ path: process.env.WALLET_ENV, secret: process.env.WALLET_SECRET })
    );

    const accounts: string[] = [];
    const reg_bytes64: RegExp = /^(0x)[0-9a-f]{64}$/i;
    if (
        process.env.DEPLOYER !== undefined &&
        process.env.DEPLOYER.trim() !== "" &&
        reg_bytes64.test(process.env.DEPLOYER)
    ) {
        accounts.push(process.env.DEPLOYER);
    } else {
        process.env.DEPLOYER = "0xd08230ff50b053557d0d38eb26694817b254c4d6cb6a383c17d7745cdbbd847e";
        accounts.push(process.env.DEPLOYER);
    }

    if (
        process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER !== undefined &&
        process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER.trim() !== "" &&
        reg_bytes64.test(process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER)
    ) {
        accounts.push(process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER);
    } else {
        process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER =
            "0x49493146c487c0c4f77b87a8bfa07e334fb8d12d944b05431520ad949598a5ed";
        accounts.push(process.env.PARTICIPANT_MANAGER_CONTRACT_OWNER);
    }

    accounts.push(
        ...[
            "0x7ca325a11f5cfe1bd7ef855da5648401d4656befe7d5de3593ec6124af5dea80",
            "0x3c4d6de316cd98a06f9e0cfa089f588a72476a09e5973d63954c62760bce082f",
            "0xc860ffc63ee52cb62c09c8bc33a17f229c8166a76dad1313ea34043cbc105255",
            "0x5493e3296ea7e1440d4819fbb82c744309cc51a2e0169f41cd06bb934c73c8d9",
            "0xee503ec0fb2d3e5294c278c6c37f3677f22c050382458a3424a4ec186332cfc7",
            "0x00fbbc845c9d32e743951aab6e5e35bd2e01393411d13f378bfec14a72d94f94",
            "0xf4f585a034b0b3a46b134ea64ea3b2f3b530c80fcf4d460fcb19f8c91363efb0",
            "0xd6a95aa14323b8840053c926b3a84f1149947758720f9b1d7c298735bcac8d2a",
            "0x258d4f52de21c8ffb42aed3ddee2b469cd7d7d5242b50a07299937f4679c4219",
            "0xdb021c179bd8e243c70dda7c2efa62a8a4114ab5e5986faac96371604512d7c7",
            "0x4aaf934d621f5082f471f69481922a640d77eab0b9345b6f966a4b7fe00b5dd2",
        ]
    );

    for (const account of accounts) {
        HardhatAccount.keys.push(account);
    }

    return HardhatAccount.keys;
}

function getTestAccounts() {
    const defaultBalance = "20000000000000000000000000000";
    const acc = getAccounts();
    return acc.map((m) => {
        return {
            privateKey: m,
            balance: defaultBalance,
        };
    });
}

// You need to export an object to set up your config
// Go to https://hardhat.org/config/ to learn more

const config = {
    solidity: {
        compilers: [
            {
                version: "0.8.16",
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 2000,
                    },
                },
            },
        ],
    },
    defaultNetwork: "hardhat",
    networks: {
        hardhat: {
            accounts: getTestAccounts(),
            gas: 8000000,
            gasPrice: 8000000000,
            blockGasLimit: 8000000,
        },
        mainnet: {
            url: process.env.MAIN_NET_URL || "",
            chainId: 2151,
            accounts: getAccounts(),
        },
        testnet: {
            url: process.env.TEST_NET_URL || "",
            chainId: 2019,
            accounts: getAccounts(),
        },
        devnet: {
            url: "http://127.0.0.1:8545",
            chainId: 24680,
            accounts: getAccounts(),
        },
        production_net: {
            url: process.env.PRODUCTION_NET_URL || "",
            chainId: Number(process.env.PRODUCTION_CHAIN_ID || "2151"),
            accounts: getAccounts(),
        },
    },
    gasReporter: {
        enabled: process.env.REPORT_GAS !== undefined,
        currency: "USD",
    },
};

export default config;
