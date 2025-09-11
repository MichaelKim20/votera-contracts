import "@nomiclabs/hardhat-ethers";
import axios from "axios";
import { Config } from "../common/Config";
import { logger } from "../common/Logger";
import { ContractManager } from "../contract/ContractManager";
import { Scheduler } from "./Scheduler";

import { IValidatorData, ValidatorStorage } from "../storage/ValidatorStorage";

import URI from "urijs";

/**
 * Creates blocks at regular intervals and stores them in IPFS and databases.
 */
export class WatchScheduler extends Scheduler {
    private _storage: ValidatorStorage;

    constructor(expression: string) {
        super(expression);
        this._storage = new ValidatorStorage();
    }

    private _config: Config | undefined;

    private get config(): Config {
        if (this._config !== undefined) return this._config;
        else {
            logger.error("Config is not ready yet.");
            process.exit(1);
        }
    }

    private _contractManager: ContractManager | undefined;

    private get contractManager(): ContractManager {
        if (this._contractManager !== undefined) return this._contractManager;
        else {
            logger.error("ContractManager is not ready yet.");
            process.exit(1);
        }
    }

    public setOption(options: any) {
        if (options) {
            if (options.config && options.config instanceof Config) this._config = options.config;
            if (options.contractManager && options.contractManager instanceof ContractManager)
                this._contractManager = options.contractManager;
        }
    }

    public async onStart() {
        //
    }

    protected async work() {
        try {
            await this.getValidators();
        } catch (error) {
            logger.error(`Failed to execute the WatchScheduler: ${error}`);
        }
    }

    protected async getValidators(): Promise<void> {
        try {
            const count = (await this.contractManager.participantManager.getLength()).toNumber();
            const size = 10;
            const validatorsOnContract: IValidatorData[] = [];
            for (let idx = 0; idx < count; idx += size) {
                const list = await this.contractManager.participantManager.getParticipantList(idx, idx + size, 0);
                validatorsOnContract.push(
                    ...list.map((m) => {
                        return { voter: m.voter, validatorKey: m.validatorKey };
                    })
                );
            }
            // logger.info("validatorsOnContract");
            // for (const m of validatorsOnContract) {
            //     logger.info(`voter: ${m.voter}, validatorKey: ${m.validatorKey}`);
            // }
            this._storage.update(validatorsOnContract);

            // logger.info("WatchScheduler.getValidators()");
            const client = axios.create();
            const response = await client.get(
                URI(this.config.setting.CLNodeURL)
                    .directory("/eth/v1/beacon/states/head")
                    .filename("validators")
                    .toString()
            );

            const votes: IValidatorData[] = [];
            const validators = response.data.data;
            for (const elem of validators) {
                if (elem.status === "active_ongoing") {
                    const validatorKey = elem.validator.pubkey;
                    const voter = await this.contractManager.depositContract.voterOf(validatorKey);
                    votes.push({
                        voter,
                        validatorKey,
                    });
                }
            }
            logger.info(
                `validators - saved : ${count} - load : ${validatorsOnContract.length} - active : ${votes.length} - total : ${validators.length}`
            );

            const wallet = await this.contractManager.getWallet(ContractManager.KEY_IDX_PMC_OWNER);
            const changed = this._storage.createChangedValidators(votes);
            logger.info(`added: ${changed.added.length}; removed: ${changed.removed.length}`);
            if (changed.added.length > 0) {
                const size = 12;
                for (let idx = 0; idx < changed.added.length; idx += size) {
                    const tx = await this.contractManager.participantManager
                        .connect(wallet)
                        .addParticipants(changed.added.slice(idx, idx + size));
                    await tx.wait();
                }
            }
            if (changed.removed.length > 0) {
                const size = 12;
                for (let idx = 0; idx < changed.removed.length; idx += size) {
                    const tx = await this.contractManager.participantManager
                        .connect(wallet)
                        .removeParticipants(changed.removed.slice(idx, idx + size).map((m) => m.voter));
                    await tx.wait();
                }
            }

            this._storage.applyChangedValidators(changed);
        } catch (error) {
            logger.error(`Failed to execute the WatchScheduler: ${error}`);
        }
    }
}
