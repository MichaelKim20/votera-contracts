import { Config } from "../common/Config";
import { ContractManager } from "../contract/ContractManager";
import { WebService } from "../service/WebService";

import express from "express";

export class DefaultRouter {
    private web_service: WebService;
    private readonly config: Config;
    private readonly contractManager: ContractManager;

    constructor(service: WebService, config: Config, contractManager: ContractManager) {
        this.web_service = service;
        this.config = config;
        this.contractManager = contractManager;
    }

    private get app(): express.Application {
        return this.web_service.app;
    }

    public async registerRoutes() {
        this.app.get("/", [], this.getHealthStatus.bind(this));
    }

    private async getHealthStatus(req: express.Request, res: express.Response) {
        return res.status(200).json("OK");
    }
}
