import { Wallet } from "ethers";
const keys = ["DEPLOYER", "OWNER"];
async function main() {
    const wallets = [];
    for (let idx = 0; idx < 10; idx++) {
        wallets.push(Wallet.createRandom());
    }

    for (let idx = 0; idx < wallets.length; idx++) {
        console.log(`"${wallets[idx].address}": {"balance": "1000000000000000000000000"},`);
    }

    for (let idx = 0; idx < wallets.length; idx++) {
        console.log(`# ${wallets[idx].address}`);
        console.log(`WALLET_IDX_${idx}=${wallets[idx].privateKey}`);
    }
    for (let idx = 0; idx < keys.length; idx++) {
        console.log(`# ${wallets[idx].address}`);
        console.log(`${keys[idx]}=${wallets[idx].privateKey}`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
