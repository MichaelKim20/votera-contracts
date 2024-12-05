import * as bodyParser from "body-parser";
// @ts-ignore
import cors from "cors";
import * as http from "http";
// @ts-ignore
import e, * as express from "express";

export class FakerAPIServer {
    protected app: express.Application;
    protected server: http.Server | null = null;
    private readonly port: number;
    private validators: string[] = [];

    constructor(port: number | string) {
        if (typeof port === "string") this.port = parseInt(port, 10);
        else this.port = port;

        this.app = e();
    }

    public addValidator(value: string): void {
        if (this.validators.find((m) => m === value) === undefined) {
            this.validators.push(value);
        }
    }

    public removeValidator(value: string): void {
        const idx = this.validators.findIndex((m) => m === value);
        if (idx > 0) {
            this.validators.splice(idx, 1);
        }
    }

    public start(): Promise<void> {
        this.app.use(bodyParser.urlencoded({ extended: false }));
        this.app.use(bodyParser.json());
        this.app.use(
            cors({
                allowedHeaders: "*",
                credentials: true,
                methods: "GET, POST",
                origin: "*",
                preflightContinue: false,
            })
        );

        this.app.get("/eth/v1/beacon/states/head/validators", [], this.getValidators.bind(this));

        // Listen on provided this.port on this.address.
        return new Promise<void>((resolve, reject) => {
            // Create HTTP server.
            this.server = http.createServer(this.app);
            this.server.on("error", reject);
            this.server.listen(this.port, () => {
                resolve();
            });
        });
    }

    public stop(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this.server != null)
                this.server.close((err?) => {
                    err === undefined ? resolve() : reject(err);
                });
            else resolve();
        });
    }

    private async getValidators(req: any, res: express.Response) {
        let idx = 0;
        const list = this.validators.map((m) => {
            return {
                index: idx++,
                balance: "40000000000000",
                status: "active_ongoing",
                validator: {
                    pubkey: m,
                },
            };
        });
        res.status(200).json({
            data: list,
        });
    }
}
