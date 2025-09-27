import {
    AgoraDepositContract,
    ParticipantManager,
    ReceptionControllerV2,
    VoteControllerV2,
} from "../../typechain-types";

import { Config } from "../common/Config";
import { logger } from "../common/Logger";
import { HardhatAccount } from "../HardhatAccount";
import { GasPriceManager } from "./GasPriceManager";

import * as hre from "hardhat";

import { Wallet } from "ethers";
import { ethers } from "hardhat";
import { Provider } from "@ethersproject/providers";
import { Signer } from "@ethersproject/abstract-signer";
import { NonceManager } from "@ethersproject/experimental";

export class ContractManager {
    public static KEY_IDX_DEPLOY = 0;
    public static KEY_IDX_PMC_OWNER = 1;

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

    private _receptionController: ReceptionControllerV2 | undefined;

    public get receptionController(): ReceptionControllerV2 {
        if (this._receptionController !== undefined) return this._receptionController;
        else {
            logger.error("receptionController is not ready yet.");
            process.exit(1);
        }
    }

    private _voteController: VoteControllerV2 | undefined;

    public get voteController(): VoteControllerV2 {
        if (this._voteController !== undefined) return this._voteController;
        else {
            logger.error("voteController is not ready yet.");
            process.exit(1);
        }
    }

    public async attach() {
        const raws = HardhatAccount.keys.map((m) => new Wallet(m, ethers.provider));
        console.log(`DEPLOY : ${raws[0].address}`);
        console.log(`PMC_OWNER : ${raws[1].address}`);

        const factory1 = await hre.ethers.getContractFactory("AgoraDepositContract");
        this._depositContract = factory1.attach(this.config.contracts.depositAddress);
        logger.info(`Deposit Contract: ${this._depositContract.address}`);

        const factory2 = await hre.ethers.getContractFactory("ParticipantManager");
        this._participantManager = factory2.attach(this.config.contracts.participantManagerAddress);
        logger.info(`ParticipantManager Contract: ${this._participantManager.address}`);

        const factory3 = await hre.ethers.getContractFactory("ReceptionControllerV2");
        this._receptionController = factory3.attach(this.config.contracts.receptionControllerAddress);
        logger.info(`ReceptionController Contract: ${this._receptionController.address}`);

        const factory4 = await hre.ethers.getContractFactory("VoteControllerV2");
        this._voteController = factory4.attach(this.config.contracts.voteControllerAddress);
        logger.info(`VoteController Contract: ${this._voteController.address}`);
    }

    public async getWallet(idx: number): Promise<Wallet> {
        return new Wallet(HardhatAccount.keys[idx], ethers.provider);
    }

    public async getSigner(idx: number): Promise<Signer> {
        return new NonceManager(new GasPriceManager(new Wallet(HardhatAccount.keys[idx]))).connect(ethers.provider);
    }

    public get provider(): Provider {
        return ethers.provider;
    }
}
