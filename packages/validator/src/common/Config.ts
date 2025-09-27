import { ArgumentParser } from "argparse";
import { Utils } from "../utils/Utils";

import extend from "extend";
import fs from "fs";
import ip from "ip";
import path from "path";
import { readYamlEnvSync } from "yaml-env-defaults";

export class Config implements IConfig {
    public server: ServerConfig;
    public logging: LoggingConfig;
    public scheduler: SchedulerConfig;
    public contracts: ContractsConfig;
    public setting: SettingConfig;

    constructor() {
        this.server = new ServerConfig();
        this.logging = new LoggingConfig();
        this.scheduler = new SchedulerConfig();
        this.contracts = new ContractsConfig();
        this.setting = new SettingConfig();
    }

    public static createWithArgument(): Config {
        // Parse the arguments
        const parser = new ArgumentParser();
        parser.add_argument("-c", "--config", {
            default: "config.yaml",
            help: "Path to the config file to use",
        });
        const args = parser.parse_args();

        let configPath = path.resolve(Utils.getInitCWD(), args.config);
        if (!fs.existsSync(configPath)) configPath = path.resolve(Utils.getInitCWD(), "config", "config.yaml");
        if (!fs.existsSync(configPath)) {
            console.error(`Config file '${configPath}' does not exists`);
            process.exit(1);
        }

        const cfg = new Config();
        try {
            cfg.readFromFile(configPath);
        } catch (error: any) {
            // Logging setup has not been completed and is output to the console.
            console.error(error.message);

            // If the process fails to read the configuration file, the process exits.
            process.exit(1);
        }
        return cfg;
    }

    public readFromFile(config_file: string) {
        const cfg = readYamlEnvSync([path.resolve(Utils.getInitCWD(), config_file)], (key) => {
            return (process.env || {})[key];
        }) as IConfig;
        this.server.readFromObject(cfg.server);
        this.logging.readFromObject(cfg.logging);
        this.scheduler.readFromObject(cfg.scheduler);
        this.contracts.readFromObject(cfg.contracts);
        this.setting.readFromObject(cfg.setting);
    }
}

export class ServerConfig implements IServerConfig {
    public address: string;
    public port: number;

    constructor(address?: string, port?: number) {
        const conf = extend(true, {}, ServerConfig.defaultValue());
        extend(true, conf, { address, port });

        if (!ip.isV4Format(conf.address) && !ip.isV6Format(conf.address)) {
            console.error(`${conf.address}' is not appropriate to use as an IP address.`);
            process.exit(1);
        }

        this.address = conf.address;
        this.port = conf.port;
    }

    public static defaultValue(): IServerConfig {
        return {
            address: "127.0.0.1",
            port: 3000,
        };
    }

    public readFromObject(config: IServerConfig) {
        const conf = extend(true, {}, ServerConfig.defaultValue());
        extend(true, conf, config);

        if (!ip.isV4Format(conf.address) && !ip.isV6Format(conf.address)) {
            console.error(`${conf.address}' is not appropriate to use as an IP address.`);
            process.exit(1);
        }
        this.address = conf.address;
        this.port = conf.port;
    }
}

export class ContractsConfig implements IContractsConfig {
    public depositAddress: string;
    public participantManagerAddress: string;
    public proposalStorageAddress: string;
    public voteControllerAddress: string;
    public receptionControllerAddress: string;

    constructor() {
        const defaults = ContractsConfig.defaultValue();
        this.depositAddress = defaults.depositAddress;
        this.participantManagerAddress = defaults.participantManagerAddress;
        this.proposalStorageAddress = defaults.proposalStorageAddress;
        this.voteControllerAddress = defaults.voteControllerAddress;
        this.receptionControllerAddress = defaults.receptionControllerAddress;
    }

    public static defaultValue(): IContractsConfig {
        return {
            depositAddress: process.env.DEPOSIT_CONTRACT_ADDRESS || "",
            participantManagerAddress: process.env.PARTICIPANT_MANAGER_CONTRACT_ADDRESS || "",
            proposalStorageAddress: process.env.PROPOSAL_STORAGE_CONTRACT_ADDRESS || "",
            voteControllerAddress: process.env.VOTE_CONTROLLER_CONTRACT_ADDRESS || "",
            receptionControllerAddress: process.env.RECEPTION_CONTROLLER_CONTRACT_ADDRESS || "",
        };
    }

    public readFromObject(config: IContractsConfig) {
        if (config.depositAddress !== undefined) this.depositAddress = config.depositAddress;
        if (config.participantManagerAddress !== undefined)
            this.participantManagerAddress = config.participantManagerAddress;
        if (config.proposalStorageAddress !== undefined) this.proposalStorageAddress = config.proposalStorageAddress;
        if (config.voteControllerAddress !== undefined) this.voteControllerAddress = config.voteControllerAddress;
        if (config.receptionControllerAddress !== undefined)
            this.receptionControllerAddress = config.receptionControllerAddress;
    }
}

export class SettingConfig implements ISettingConfig {
    public CLNodeURL: string;
    public voterStartBlockNumber: string;

    constructor() {
        const defaults = SettingConfig.defaultValue();
        this.CLNodeURL = defaults.CLNodeURL;
        this.voterStartBlockNumber = defaults.voterStartBlockNumber;
    }

    public static defaultValue(): ISettingConfig {
        return {
            CLNodeURL: process.env.CL_NODE_URL || "",
            voterStartBlockNumber: "0",
        };
    }

    public readFromObject(config: ISettingConfig) {
        if (config.CLNodeURL !== undefined) this.CLNodeURL = config.CLNodeURL;
        if (config.voterStartBlockNumber !== undefined) this.voterStartBlockNumber = config.voterStartBlockNumber;
    }
}

export class LoggingConfig implements ILoggingConfig {
    public level: string;

    constructor() {
        const defaults = LoggingConfig.defaultValue();
        this.level = defaults.level;
    }

    public static defaultValue(): ILoggingConfig {
        return {
            level: "info",
        };
    }

    public readFromObject(config: ILoggingConfig) {
        if (config.level) this.level = config.level;
    }
}

export class SchedulerConfig implements ISchedulerConfig {
    public enable: boolean;
    public items: ISchedulerItemConfig[];

    constructor() {
        const defaults = SchedulerConfig.defaultValue();
        this.enable = defaults.enable;
        this.items = defaults.items;
    }

    public static defaultValue(): ISchedulerConfig {
        return {
            enable: false,
            items: [
                {
                    name: "node",
                    enable: false,
                    expression: "*/1 * * * * *",
                },
            ],
        } as unknown as ISchedulerConfig;
    }

    public readFromObject(config: ISchedulerConfig) {
        this.enable = false;
        this.items = [];
        if (config === undefined) return;
        if (config.enable !== undefined) this.enable = config.enable.toString().toLowerCase() === "true";
        if (config.items !== undefined)
            this.items = config.items.map((m) => {
                return {
                    name: m.name,
                    enable: m.enable.toString().toLowerCase() === "true",
                    expression: m.expression,
                };
            });
    }

    public getScheduler(name: string): ISchedulerItemConfig | undefined {
        return this.items.find((m) => m.name === name);
    }
}

export interface IServerConfig {
    address: string;
    port: number;
}

export interface ILoggingConfig {
    level: string;
}

export interface ISchedulerItemConfig {
    name: string;
    enable: boolean;
    expression: string;
}

export interface ISchedulerConfig {
    enable: boolean;
    items: ISchedulerItemConfig[];
    getScheduler(name: string): ISchedulerItemConfig | undefined;
}

export interface IContractsConfig {
    depositAddress: string;
    participantManagerAddress: string;
    proposalStorageAddress: string;
    voteControllerAddress: string;
    receptionControllerAddress: string;
}

export interface ISettingConfig {
    CLNodeURL: string;
    voterStartBlockNumber: string;
}

export interface IConfig {
    server: IServerConfig;
    logging: ILoggingConfig;
    scheduler: ISchedulerConfig;
    contracts: IContractsConfig;
    setting: ISettingConfig;
}
