import * as crypto from "crypto";
import * as fs from "fs";

export class ContractUtils {
    public static StringToBuffer(hex: string): Buffer {
        const start = hex.substring(0, 2) === "0x" ? 2 : 0;
        return Buffer.from(hex.substring(start), "hex");
    }

    public static BufferToString(data: Buffer): string {
        return "0x" + data.toString("hex");
    }

    public static getTimeStamp(): number {
        return Math.floor(new Date().getTime() / 1000);
    }

    public static getTimeStampBigInt(): bigint {
        return BigInt(new Date().getTime()) / BigInt(1000);
    }

    public static getTimeStamp10(): number {
        return Math.floor(new Date().getTime() / 10000) * 10;
    }

    public static delay(interval: number): Promise<void> {
        return new Promise<void>((resolve, _) => {
            setTimeout(resolve, interval);
        });
    }

    public static getHash(data: Buffer, nonce?: Buffer): string {
        const hash = crypto.createHash("sha256");
        hash.update(data);
        if (nonce !== undefined) hash.update(nonce);
        return "0x" + hash.digest("hex");
    }

    public static readFile(filename: string): Buffer {
        return fs.readFileSync(filename);
    }

    public static getFileHash(filename: string, nonce?: Buffer): Promise<string> {
        return new Promise<string>((resolve) => {
            const hash = crypto.createHash("sha256");
            const input = fs.createReadStream(filename);
            input.on("readable", () => {
                const data = input.read();
                if (data) hash.update(data);
                else {
                    if (nonce !== undefined) hash.update(nonce);
                    return resolve("0x" + hash.digest("hex"));
                }
            });
        });
    }

    public static appendFile(filename: string, data: string | Buffer): Promise<void> {
        return new Promise<void>((resolve) => {
            fs.appendFile(filename, data, function (err) {
                resolve();
            });
        });
    }

    public static deleteFile(filename: string): Promise<void> {
        return new Promise<void>((resolve) => {
            fs.unlink(filename, function (err) {
                resolve();
            });
        });
    }

    public static nonceBuffer(n: number): Buffer {
        return Buffer.from(n.toString(10).padStart(8, "0"));
    }
}
