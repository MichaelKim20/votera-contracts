import { Wallet } from "ethers";

async function main() {
    const accounts = [];
    for (let idx = 0; idx < 100; idx++) {
        const wallet = Wallet.createRandom();
        accounts.push({
            privateKey: wallet.privateKey,
            address: wallet.address,
        });
    }
    console.log(JSON.stringify(accounts, null, 2));

    console.log(
        JSON.stringify(
            accounts.map((m) => m.privateKey),
            null,
            2
        )
    );

    for (let idx = 0; idx < accounts.length; idx++) {
        console.log(`"${accounts[idx].address}": {"balance": "1000000000000000000000000"},`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
