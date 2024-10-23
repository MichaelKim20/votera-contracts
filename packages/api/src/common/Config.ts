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
    public storage: Storage;

    constructor() {
        this.server = new ServerConfig();
        this.logging = new LoggingConfig();
        this.storage = new Storage();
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
        this.storage.readFromObject(cfg.storage);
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
            port: 5050,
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

export class Storage implements IStorage {
    public s3_region: string;
    public s3_access_key: string;
    public s3_secret_key: string;
    public s3_bucket: string;

    constructor() {
        const defaults = Storage.defaultValue();
        this.s3_region = defaults.s3_region;
        this.s3_access_key = defaults.s3_access_key;
        this.s3_secret_key = defaults.s3_secret_key;
        this.s3_bucket = defaults.s3_bucket;
    }

    public static defaultValue(): IStorage {
        return {
            s3_region: "",
            s3_access_key: "",
            s3_secret_key: "",
            s3_bucket: "",
        };
    }

    public readFromObject(config: IStorage) {
        if (config.s3_region !== undefined) this.s3_region = config.s3_region;
        if (config.s3_access_key !== undefined) this.s3_access_key = config.s3_access_key;
        if (config.s3_secret_key !== undefined) this.s3_secret_key = config.s3_secret_key;
        if (config.s3_bucket !== undefined) this.s3_bucket = config.s3_bucket;
    }
}

export interface IServerConfig {
    address: string;
    port: number;
}

export interface ILoggingConfig {
    level: string;
}

export interface IStorage {
    s3_region: string;
    s3_access_key: string;
    s3_secret_key: string;
    s3_bucket: string;
}

export interface IConfig {
    server: IServerConfig;
    logging: ILoggingConfig;
    storage: IStorage;
}
