import { AgoraDepositContract, ParticipantManager } from "../../typechain-types";

import { Config } from "../common/Config";
import { logger } from "../common/Logger";

import * as hre from "hardhat";

import { HardhatAccount } from "../HardhatAccount";
import { Wallet } from "ethers";
import { ethers } from "hardhat";

export class ContractManager {
    public static KEY_IDX_DEPLOY = 0;
    public static KEY_IDX_CBC_OWNER = 1;
    public static KEY_IDX_PMC_OWNER = 2;

    private readonly config: Config;

    constructor(config: Config) {
        this.config = config;
    }

    private _depositContract: AgoraDepositContract | undefined;

    public get depositContract(): AgoraDepositContract {
        if (this._depositContract !== undefined) return this._depositContract;
        else {
            logger.error("depositContract is not ready yet.");
            process.exit(1);
        }
    }

    private _participantManager: ParticipantManager | undefined;

    public get participantManager(): ParticipantManager {
        if (this._participantManager !== undefined) return this._participantManager;
        else {
            logger.error("participantManager is not ready yet.");
            process.exit(1);
        }
    }

    public async attach() {
        const raws = HardhatAccount.keys.map((m) => new Wallet(m, ethers.provider));

        const factory1 = await hre.ethers.getContractFactory("AgoraDepositContract");
        this._depositContract = factory1.attach(this.config.contracts.depositAddress);
        logger.info(`Deposit Contract: ${this._depositContract.address}`);

        const factory2 = await hre.ethers.getContractFactory("ParticipantManager");
        this._participantManager = factory2.attach(this.config.contracts.participantAddress);
        logger.info(`ParticipantManager Contract: ${this._participantManager.address}`);
    }

    public async getWallet(idx: number): Promise<Wallet> {
        return new Wallet(HardhatAccount.keys[idx], ethers.provider);
    }
}
