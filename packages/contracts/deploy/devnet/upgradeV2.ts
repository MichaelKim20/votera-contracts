import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";
import { HardhatAccount } from "../../src/HardhatAccount";
import { BudgetManagerV2, ParticipantStorageV2, ReceptionControllerV2, VoteControllerV2 } from "../../typechain-types";

import { BaseContract, Wallet } from "ethers";
import { ethers, upgrades } from "hardhat";

import * as fs from "fs";

export const CONTRACT_ADDRESSES: { [key: string]: string } = {
    ParticipantStorage: "0x5d4fED705Eb4419e13C1E4946CBe844b0Eb7e06D",
    BudgetManager: "0x5557a592BB8f2137C5b8F4f031497f5c283EFC53",
    ReceptionController: "0xD3Bb4e011d6D5CFf71Cd6410B6B094556E326Dc9",
    VoteController: "0xDd7D1029b1D7A131dd64b3c4c6bc10D7a2302853",
};

interface IDeployedContract {
    name: string;
    address: string;
    contract: BaseContract;
}

interface IParticipantData {
    voter: string;
    validatorKey: string;
}

export interface IAccount {
    deployer: Wallet;
    commons_budget_contract_owner: Wallet;
    participant_manager_contract_owner: Wallet;
    evaluator_manager_contract_owner: Wallet;
    voters: Wallet[];
    evaluators: Wallet[];
    validators: IParticipantData[];
}

type FnDeployer = (accounts: IAccount, deployment: Deployments) => Promise<any>;

export class Deployments {
    static filename = `./deploy/devnet/deployed_contracts.json`;
    public deployments: Map<string, IDeployedContract>;
    public deployers: FnDeployer[];
    public accounts: IAccount;
    public chainId: number;

    constructor(chainId: number) {
        console.log("ChainId: ", chainId);

        this.chainId = chainId;
        this.deployments = new Map<string, IDeployedContract>();
        this.deployers = [];

        const raws = HardhatAccount.keys.map((m) => new Wallet(m, ethers.provider));
        const [
            deployer,
            commons_budget_contract_owner,
            participant_manager_contract_owner,
            evaluator_manager_contract_owner,
        ] = raws;
        const voters: any = JSON.parse(fs.readFileSync("./deploy/devnet/votes.json", "utf8"));
        const evaluators: any = JSON.parse(fs.readFileSync("./test/data/evaluator.json", "utf8"));
        this.accounts = {
            deployer,
            commons_budget_contract_owner,
            participant_manager_contract_owner,
            evaluator_manager_contract_owner,
            voters: voters.map((m: string) => new Wallet(m, ethers.provider)),
            evaluators: evaluators.map((m: any) => new Wallet(m.privateKey, ethers.provider)),
            validators: voters.map((m: any) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            }),
        };
        console.log("deployer: ", this.accounts.deployer.address);
        console.log("commons_budget_contract_owner: ", this.accounts.commons_budget_contract_owner.address);
        console.log("participant_manager_contract_owner: ", this.accounts.participant_manager_contract_owner.address);
    }

    public addContract(name: string, address: string, contract: BaseContract) {
        this.deployments.set(name, {
            name,
            address,
            contract,
        });
    }

    public getContract(name: string): BaseContract | undefined {
        const info = this.deployments.get(name);
        if (info !== undefined) {
            return info.contract;
        } else {
            return undefined;
        }
    }

    public getContractAddress(name: string): string | undefined {
        const info = this.deployments.get(name);
        if (info !== undefined) {
            return info.address;
        } else {
            return undefined;
        }
    }

    public addDeployer(deployer: FnDeployer) {
        this.deployers.push(deployer);
    }

    public async doDeploy() {
        for (const elem of this.deployers) {
            try {
                await elem(this.accounts, this);
            } catch (error) {
                console.log(error);
            }
        }
    }

    public async loadContractInfo() {
        if (!fs.existsSync(Deployments.filename)) return;

        const data: any = JSON.parse(fs.readFileSync(Deployments.filename, "utf-8"));

        for (const key of Object.keys(data)) {
            let name: string;
            name = key;
            const address = data[key];
            console.log(`Load ${name} - ${address}...`);
            this.deployments.set(key, {
                name,
                address,
                contract: (await ethers.getContractFactory(name)).attach(address),
            });
        }
    }

    public saveContractInfo() {
        const contents: any = {};
        for (const key of this.deployments.keys()) {
            const item = this.deployments.get(key);
            if (item !== undefined) {
                contents[key] = item.address;
            }
        }
        fs.writeFileSync(Deployments.filename, JSON.stringify(contents), "utf-8");
    }
}

async function upgradeParticipantStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "ParticipantStorage";
    console.log(`Upgrade ${contractName}...`);
    console.log(`CONTRACT_ADDRESSES.ParticipantStorage: ${CONTRACT_ADDRESSES.ParticipantStorage}`);

    const factory = await ethers.getContractFactory("ParticipantStorageV2");
    const upgraded = (await upgrades.upgradeProxy(
        CONTRACT_ADDRESSES.ParticipantStorage,
        factory.connect(accounts.deployer)
    )) as ParticipantStorageV2;
    await upgraded.deployed();
    await upgraded.deployTransaction.wait();

    deployment.addContract(contractName, upgraded.address, upgraded);
    console.log(`Upgraded ${contractName} to ${upgraded.address}`);
}

async function upgradeReceptionController(accounts: IAccount, deployment: Deployments) {
    const contractName = "ReceptionController";
    console.log(`Upgrade ${contractName}...`);

    const factory = await ethers.getContractFactory("ReceptionControllerV2");
    const upgraded = (await upgrades.upgradeProxy(
        CONTRACT_ADDRESSES.ReceptionController,
        factory.connect(accounts.deployer)
    )) as ReceptionControllerV2;
    await upgraded.deployed();
    await upgraded.deployTransaction.wait();

    deployment.addContract(contractName, upgraded.address, upgraded);
    console.log(`Upgraded ${contractName} to ${upgraded.address}`);
}

async function upgradeBudgetManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "BudgetManager";
    console.log(`Upgrade ${contractName}...`);

    const factory = await ethers.getContractFactory("BudgetManagerV2");
    const upgraded = (await upgrades.upgradeProxy(
        CONTRACT_ADDRESSES.BudgetManager,
        factory.connect(accounts.deployer)
    )) as BudgetManagerV2;
    await upgraded.deployed();
    await upgraded.deployTransaction.wait();

    deployment.addContract(contractName, upgraded.address, upgraded);
    console.log(`Upgraded ${contractName} to ${upgraded.address}`);
}

async function upgradeVoteController(accounts: IAccount, deployment: Deployments) {
    const contractName = "VoteController";
    console.log(`Upgrade ${contractName}...`);

    const factory = await ethers.getContractFactory("VoteControllerV2");
    const upgraded = (await upgrades.upgradeProxy(
        CONTRACT_ADDRESSES.VoteController,
        factory.connect(accounts.deployer)
    )) as VoteControllerV2;
    await upgraded.deployed();
    await upgraded.deployTransaction.wait();

    deployment.addContract(contractName, upgraded.address, upgraded);
    console.log(`Upgraded ${contractName} to ${upgraded.address}`);
}

async function main() {
    const source = "./deploy/devnet/.openzeppelin/unknown-24680.json";
    const target = "./.openzeppelin/unknown-24680.json";
    fs.copyFileSync(source, target);

    const network = await ethers.provider.getNetwork();
    const chainId = network.chainId;
    const deployments = new Deployments(chainId);

    deployments.addDeployer(upgradeParticipantStorage);
    deployments.addDeployer(upgradeReceptionController);
    deployments.addDeployer(upgradeBudgetManager);
    deployments.addDeployer(upgradeVoteController);

    await deployments.loadContractInfo();

    await deployments.doDeploy();

    deployments.saveContractInfo();
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
