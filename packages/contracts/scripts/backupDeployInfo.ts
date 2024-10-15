import * as fs from "fs";
import * as path from "path";

function moveFiles(sourceDir: string, targetDir: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        fs.readdir(sourceDir, (err, files) => {
            if (err) {
                reject(err);
                return;
            }
            files.forEach((file) => {
                const oldPath = path.join(sourceDir, file);
                const newPath = path.join(targetDir, file);
                const stat = fs.lstatSync(oldPath);

                if (stat.isDirectory()) {
                    moveFiles(oldPath, targetDir)
                        .then(() => {
                            if (files.indexOf(file) === files.length - 1) {
                                resolve();
                            }
                        })
                        .catch((err2) => reject(err2));
                } else if (stat.isFile()) {
                    fs.rename(oldPath, newPath, (err3) => {
                        if (err3) {
                            reject(err);
                            return;
                        }

                        if (files.indexOf(file) === files.length - 1) {
                            resolve();
                        }
                    });
                }
            });
        });
    });
}

async function main() {
    const source = ".openzeppelin";
    if (!fs.existsSync(source)) return;
    const date = new Date().getTime();
    let target = "";
    let deployed_contracts_file = "";

    if (process.argv[3] === "1") {
        target = `./deployments/mainnet/${date.toString()}`;
        deployed_contracts_file = "./deploy/mainnet/deployed_contracts.json";
    } else if (process.argv[3] === "2") {
        target = `./deployments/testnet/${date.toString()}`;
        deployed_contracts_file = "./deploy/testnet/deployed_contracts.json";
    } else if (process.argv[3] === "3") {
        target = `./deployments/devnet/${date.toString()}`;
        deployed_contracts_file = "./deploy/devnet/deployed_contracts.json";
    }

    if (!fs.existsSync(target)) {
        fs.mkdirSync(target, { recursive: true });
        await moveFiles(source, target);
        fs.renameSync(deployed_contracts_file, target + "/deployed_contracts.json");
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
