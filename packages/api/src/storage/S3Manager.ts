import { Config } from "../common/Config";
import { IStorageManager } from "./IStorageManager";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import axios, { AxiosInstance } from "axios";

export class S3Manager implements IStorageManager {
    private test: boolean;
    private config: Config;
    private buckets: Map<string, string>;
    private s3_clients: Map<string, S3Client>;
    private axios_clients: Map<string, AxiosInstance>;

    constructor(config: Config) {
        this.config = config;
        this.buckets = new Map<string, string>();
        this.s3_clients = new Map<string, S3Client>();
        this.axios_clients = new Map<string, AxiosInstance>();
        for (const item of this.config.storage.items) {
            const s3Client = new S3Client({
                region: item.s3_region,
                credentials: {
                    accessKeyId: item.s3_access_key,
                    secretAccessKey: item.s3_secret_key,
                },
            });
            this.s3_clients.set(item.network, s3Client);

            const axClient = axios.create({
                baseURL: `https://${item.s3_bucket}.s3.${item.s3_region}.amazonaws.com`,
            });
            this.axios_clients.set(item.network, axClient);

            this.buckets.set(item.network, item.s3_bucket);
        }
        this.test = false;
    }

    public setTest(value: boolean) {
        this.test = value;
    }

    public add(network: string, data: string | Buffer, filename: string): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            const s3Client = this.s3_clients.get(network);
            if (s3Client !== undefined) {
                const params = {
                    Body: data,
                    Bucket: this.buckets.get(network),
                    Key: filename,
                };
                const command = new PutObjectCommand(params);
                s3Client
                    .send(command)
                    .then(() => {
                        return resolve(filename);
                    })
                    .catch((reason: any) => {
                        return reject(reason);
                    });
            } else {
                return reject(new Error(`Not found network(${network})`));
            }
        });
    }

    public exists(network: string, filename: string): Promise<boolean> {
        return new Promise<boolean>((resolve, reject) => {
            const axClient = this.axios_clients.get(network);
            if (axClient !== undefined) {
                axClient
                    .get(filename)
                    .then((response) => {
                        return resolve(true);
                    })
                    .catch((reason) => {
                        if (reason.response !== undefined && reason.response.status !== undefined) {
                            if (reason.response.status === 404) return resolve(false);
                            else return reject(reason);
                        } else return reject(reason);
                    });
            } else {
                return reject(new Error(`Not found network(${network})`));
            }
        });
    }
}
