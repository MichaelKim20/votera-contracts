import "@nomiclabs/hardhat-ethers";
import { Config } from "../common/Config";
import { logger } from "../common/Logger";
import { ContractManager } from "../contract/ContractManager";
import { Scheduler } from "./Scheduler";
import { ProposalStorage__factory } from "../../typechain-types";
import { ProposalStorageInterface } from "../../typechain-types/votera-contracts/contracts/storage/ProposalStorage";
import { Utils } from "../utils/Utils";
import fs from "fs";

enum ProposalStates {
    NONE,
    OPENED,
    CLOSED,
}

enum ProposalPeriod {
    NONE,
    ASSESSMENT,
    VOTE,
    EXECUTION,
    FINISHED,
}

/**
 * Creates blocks at regular intervals and stores them in IPFS and databases.
 */
export class VoterScheduler extends Scheduler {
    private interface: ProposalStorageInterface | undefined;

    constructor(expression: string) {
        super(expression);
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

    private _blockNumber: bigint = 0n;
    private getLatestNumber(): bigint {
        const filename = "./config/latest.json";
        if (fs.existsSync(filename)) {
            const data = JSON.parse(fs.readFileSync("./config/latest.json", "utf-8"));
            if (data.latest !== undefined) this._blockNumber = BigInt(data.latest);
            else this._blockNumber = BigInt(this.config.setting.voterStartBlockNumber);
        } else this._blockNumber = BigInt(this.config.setting.voterStartBlockNumber);
        return this._blockNumber;
    }

    private setLatestNumber(value: bigint): void {
        this._blockNumber = value;
        const data = {
            latest: this._blockNumber.toString(),
        };
        fs.writeFileSync("./config/latest.json", JSON.stringify(data), "utf-8");
    }

    protected async work() {
        try {
            await this.getEvents();
        } catch (error) {
            logger.error(`Failed to execute the WatchScheduler: ${error}`);
        }
    }

    protected async getEvents(): Promise<void> {
        try {
            if (this.interface === undefined) {
                this.interface = ProposalStorage__factory.createInterface();
            }
            const proposalStorageInterface = this.interface;
            const block = await this.contractManager.provider.getBlock("latest");
            const latestBlockNumber = BigInt(block.number);
            const latestCollectedNumber = this.getLatestNumber();

            let from: bigint;
            if (latestCollectedNumber === latestBlockNumber) {
                return;
            } else {
                from = latestCollectedNumber + 1n;
                if (from > latestBlockNumber) {
                    from = BigInt(this.config.setting.voterStartBlockNumber);
                    logger.warn(`Reset to collect from the beginning ${Number(from)}`);
                }
            }

            logger.info(`Collect Logs - ${Number(from)} - ${Number(latestBlockNumber)}`);
            const topics = [
                [
                    this.interface.getEventTopic("UpdatedProposalStates"),
                    this.interface.getEventTopic("UpdatedProposalPeriod"),
                ],
            ];
            const logs1 = await this.contractManager.provider.getLogs({
                fromBlock: Number(from),
                toBlock: Number(latestBlockNumber),
                address: this.config.contracts.proposalStorageAddress,
                topics,
            });

            const signer = await this.contractManager.getSigner(ContractManager.KEY_IDX_DEPLOY);
            const events = logs1.map((m: any) => {
                return proposalStorageInterface.parseLog(m);
            });
            for (const event of events) {
                if (event.eventFragment.name === "UpdatedProposalStates") {
                    if (event.args.newState === ProposalStates.OPENED) {
                        console.log(`${event.eventFragment.name} : ${event.args.proposalId} => create voters`);

                        const votersLength = (await this.contractManager.participantManager.getLength()).toNumber();
                        const pageSize = 30;
                        const maxPage = Math.ceil(votersLength / pageSize);
                        let page = 0;
                        for (let idx = 0; idx < votersLength; idx += pageSize) {
                            console.log(
                                `create voter on proposal [${event.args.proposalId}] part: ${page + 1}/${maxPage}...`
                            );
                            try {
                                await this.contractManager.receptionController
                                    .connect(signer)
                                    .createParticipantPart(
                                        event.args.proposalId,
                                        idx,
                                        Math.min(idx + pageSize, votersLength)
                                    );
                            } catch (error) {
                                logger.error(`Failed to execute createParticipantPart: ${page} - ${error}`);
                            }
                            await Utils.delay(3000);
                            page++;
                        }
                    }
                } else if (event.eventFragment.name === "UpdatedProposalPeriod") {
                    if (event.args.newPeriod === ProposalPeriod.VOTE) {
                        console.log(`${event.eventFragment.name} : ${event.args.proposalId} => send voting cost`);

                        const votersLength = (await this.contractManager.participantManager.getLength()).toNumber();
                        const pageSize = 30;
                        const maxPage = Math.ceil(votersLength / pageSize);
                        let page = 0;
                        for (let idx = 0; idx < votersLength; idx += pageSize) {
                            console.log(
                                `send voting cost on proposal [${event.args.proposalId}] part: ${
                                    page + 1
                                }/${maxPage}...`
                            );
                            try {
                                await this.contractManager.voteController
                                    .connect(signer)
                                    .sendVoteCostPart(
                                        event.args.proposalId,
                                        idx,
                                        Math.min(idx + pageSize, votersLength)
                                    );
                            } catch (error) {
                                logger.error(`Failed to execute sendVoteCostPart: ${page} - ${error}`);
                            }
                            await Utils.delay(3000);
                            page++;
                        }
                    }
                }
            }

            this.setLatestNumber(latestBlockNumber);
        } catch (error) {
            logger.error(`Failed to execute the VoterScheduler: ${error}`);
        }
    }
}
