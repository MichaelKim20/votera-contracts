import { Config } from "../common/Config";
import { IStorageManager } from "./IStorageManager";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import axios, { AxiosInstance } from "axios";

export class S3Manager implements IStorageManager {
    private test: boolean;
    private config: Config;
    private s3_client: S3Client;
    private axios_client: AxiosInstance;

    constructor(config: Config) {
        this.config = config;
        this.s3_client = new S3Client({
            region: this.config.storage.s3_region,
            credentials: {
                accessKeyId: this.config.storage.s3_access_key,
                secretAccessKey: this.config.storage.s3_secret_key,
            },
        });
        this.axios_client = axios.create({
            baseURL: `https://${this.config.storage.s3_bucket}.s3.${this.config.storage.s3_region}.amazonaws.com`,
        });
        this.test = false;
    }

    public setTest(value: boolean) {
        this.test = value;
    }

    public add(data: string | Buffer, filename: string): Promise<string> {
        return new Promise<string>((resolve, reject) => {
            const params = {
                Body: data,
                Bucket: this.config.storage.s3_bucket,
                Key: filename,
            };
            const command = new PutObjectCommand(params);
            this.s3_client
                .send(command)
                .then(() => {
                    return resolve(filename);
                })
                .catch((reason: any) => {
                    return reject(reason);
                });
        });
    }

    public exists(filename: string): Promise<boolean> {
        return new Promise<boolean>((resolve, reject) => {
            this.axios_client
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
        });
    }
}
