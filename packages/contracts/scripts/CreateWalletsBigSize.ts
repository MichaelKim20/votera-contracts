import { Wallet } from "ethers";
async function main() {
    const wallets = [];
    for (let idx = 0; idx < 2000; idx++) {
        const wallet = Wallet.createRandom();
        wallets.push({
            address: wallet.address,
            privateKey: wallet.privateKey,
        });
    }
    console.log(JSON.stringify(wallets));

    // tslint:disable-next-line:prefer-for-of
    for (let idx = 0; idx < wallets.length; idx++) {
        console.log(`"${wallets[idx].address}": {"balance": "1000000000000000000000000"},`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
