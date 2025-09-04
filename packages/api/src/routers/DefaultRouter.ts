import { Config } from "../common/Config";
import { WebService } from "../service/WebService";
import { ResponseMessage } from "../utils/Errors";

import express from "express";
import { param } from "express-validator";

// @ts-ignore
import multer from "multer";
import { ContractUtils } from "../utils/ContractUtils";

import path from "path";
import { S3Manager } from "../storage/S3Manager";

export class DefaultRouter {
    private web_service: WebService;
    private readonly config: Config;
    private s3manager: S3Manager;

    constructor(service: WebService, config: Config) {
        this.web_service = service;
        this.config = config;
        this.s3manager = new S3Manager(this.config);
    }

    private get app(): express.Application {
        return this.web_service.app;
    }

    public async registerRoutes() {
        const upload = multer({
            dest: "uploads/",
        });

        this.app.get("/", [], this.getHealthStatus.bind(this));
        this.app.post(
            "/upload/:network",
            upload.single("proposal"),
            [param("network").exists().trim().toLowerCase().isIn(["mainnet", "testnet", "devnet"])],
            this.uploadProposal.bind(this)
        );
    }

    private async getHealthStatus(req: express.Request, res: express.Response) {
        return res.status(200).json(this.makeResponseData(0, { message: "OK" }, undefined));
    }

    private makeResponseData(code: number, data: any, error?: any): any {
        return {
            code,
            data,
            error,
        };
    }

    private async uploadProposal(req: any, res: express.Response) {
        if (req.file === undefined) {
            return res.status(200).json(ResponseMessage.getErrorMessage("2001"));
        }
        const network = req.params.network;
        const original = req.file.originalname.split(".");
        const filename = original.slice(0, 1).join("");
        const ext = original.filter(Boolean).slice(1).join(".").toLowerCase();
        if (ext !== "pdf") {
            await ContractUtils.deleteFile(path.resolve(req.file.path));
            return res.status(200).json(ResponseMessage.getErrorMessage("2002"));
        }

        const size = req.file.size;
        let filename_storage: string = "";

        let nonce = 0;
        let hash = "";
        const contentsBuffer = ContractUtils.readFile(path.resolve(req.file.path));
        while (true) {
            const nonceBuffer = ContractUtils.nonceBuffer(nonce);
            hash = ContractUtils.getHash(contentsBuffer, nonceBuffer);
            filename_storage = `${hash}.${ext}`.toLowerCase();
            if (!(await this.s3manager.exists(network, filename_storage))) {
                await this.s3manager.add(network, Buffer.concat([contentsBuffer, nonceBuffer]), filename_storage);
                break;
            }
            nonce++;
        }
        await ContractUtils.deleteFile(path.resolve(req.file.path));
        return res
            .status(200)
            .json(this.makeResponseData(0, { hash, nonce, filename, ext, size, filename_storage }, undefined));
    }
}
