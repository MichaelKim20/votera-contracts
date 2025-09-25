import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";
import { HardhatAccount } from "../../../src/HardhatAccount";
import { Amount, BOACoin } from "../../../src/utils/Amount";
import {
    AddressStorage,
    AssessmentController,
    AssessmentStorage,
    BudgetManager,
    BudgetManagerV2,
    EvaluatorManager,
    EvaluatorStorage,
    ExecutionManager,
    IssuedContract,
    ParamStorage,
    ParticipantManager,
    ParticipantStorage,
    ParticipantStorageV2,
    ProposalStorage,
    ReceptionController,
    ReceptionControllerV2,
    VoteController,
    VoteControllerV2,
    VoteStorage,
} from "../../../typechain-types";

import { BaseContract, Wallet } from "ethers";
import { ethers, upgrades } from "hardhat";

import { expect } from "chai";
import * as fs from "fs";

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
    owner: Wallet;
    users: Wallet[];
    voters: Wallet[];
    evaluators: Wallet[];
    validators: IParticipantData[];
}

type FnDeployer = (accounts: IAccount, deployment: Deployments) => Promise<any>;

export class Deployments {
    public deployments: Map<string, IDeployedContract>;
    public accounts: IAccount;

    constructor() {
        this.deployments = new Map<string, IDeployedContract>();

        const raws = HardhatAccount.keys.map((m) => new Wallet(m, ethers.provider));
        const [
            deployer,
            commons_budget_contract_owner,
            owner,
            user01,
            user02,
            user03,
            user04,
            user05,
            user06,
            user07,
            user08,
            user09,
            user10,
        ] = raws;
        const voters: any = JSON.parse(fs.readFileSync("./test/data/votes_big.json", "utf8"));
        const evaluators: any = JSON.parse(fs.readFileSync("./test/data/evaluator.json", "utf8"));
        this.accounts = {
            deployer,
            commons_budget_contract_owner,
            owner,
            users: [user01, user02, user03, user04, user05, user06, user07, user08, user09, user10],
            voters: voters.map((m: any) => new Wallet(m.privateKey, ethers.provider)),
            evaluators: evaluators.map((m: any) => new Wallet(m.privateKey, ethers.provider)),
            validators: voters.map((m: any) => {
                return { voter: m.address, validatorKey: m.validatorKey };
            }),
        };
    }

    public addContract(name: string, address: string, contract: BaseContract) {
        const value = this.deployments.get(name);
        if (value === undefined) {
            this.deployments.set(name, {
                name,
                address,
                contract,
            });
        } else {
            value.address = address;
            value.contract = contract;
        }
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

    public async doDeployAll() {
        const deployers: FnDeployer[] = [
            transferToVoter,
            deployAddressStorage,
            deployIssuedContract,
            deployBudgetManager,
            deployParamStorage,
            deployParticipantStorage,
            deployEvaluatorStorage,
            deployProposalStorage,
            deployAssessmentStorage,
            deployVoteStorage,
            deployReceptionController,
            deployAssessmentController,
            deployVoteController,
            deployEvaluatorManager,
            deployParticipantManager,
            deployExecutionManager,
            upgradeParticipantStorage,
            upgradeReceptionController,
            upgradeBudgetManager,
            upgradeVoteController,
        ];
        for (const elem of deployers) {
            try {
                await elem(this.accounts, this);
            } catch (error) {
                console.log(error);
            }
        }
    }
}

async function transferToVoter(accounts: IAccount, deployment: Deployments) {
    for (const voter of accounts.voters) {
        await accounts.owner.sendTransaction({
            to: voter.address,
            value: Amount.make("1000000", 18).value,
        });
    }
    for (const evaluator of accounts.evaluators) {
        await accounts.owner.sendTransaction({
            to: evaluator.address,
            value: Amount.make("1000000", 18).value,
        });
    }
}

async function deployAddressStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "AddressStorage";
    console.log(`Deploy ${contractName}...`);

    const factory = await ethers.getContractFactory("AddressStorage");
    const contract = await upgrades.deployProxy(factory.connect(accounts.deployer), [], {
        initializer: "initialize",
        kind: "uups",
    });
    await contract.deployed();
    await contract.deployTransaction.wait();

    deployment.addContract(contractName, contract.address, contract);
    console.log(`Deployed ${contractName} to ${contract.address}`);
}

async function deployIssuedContract(accounts: IAccount, deployment: Deployments) {
    const contractName = "IssuedContract";
    console.log(`Deploy ${contractName}...`);

    const factory = await ethers.getContractFactory("IssuedContract");
    const contract = (await factory.connect(accounts.deployer).deploy()) as IssuedContract;
    await contract.deployed();
    await contract.deployTransaction.wait();

    deployment.addContract(contractName, contract.address, contract);
    console.log(`Deployed ${contractName} to ${contract.address}`);
    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        await addressStorage.connect(accounts.deployer).setAddress("IssuedContract", contract.address);
    }
    await accounts.owner.sendTransaction({
        to: contract.address,
        value: Amount.make("100000000", 18).value,
    });

    const balance = new BOACoin(await ethers.provider.getBalance(contract.address));
    console.log(`Balance of Issued Contract: ${balance.toDisplayString(true, 2)}`);
}

async function deployBudgetManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "BudgetManager";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("BudgetManager");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as BudgetManager;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);

        const issuedContract = deployment.getContract("IssuedContract") as IssuedContract;
        if (issuedContract !== undefined) {
            await issuedContract.connect(accounts.deployer).setCommonsBudgetAddress(contract.address);
        }
    }
}

async function deployParamStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "ParamStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ParamStorage");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ParamStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployParticipantStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "ParticipantStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ParticipantStorage");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ParticipantStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployProposalStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "ProposalStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ProposalStorage");
        const contract = (await upgrades.deployProxy(
            factory.connect(accounts.deployer),
            [
                addressStorage.address,
                { minAssessmentDays: 7, maxAssessmentDays: 14, minVoteDays: 14, maxVoteDays: 28, units: 86400 },
            ],
            {
                initializer: "initialize",
                kind: "uups",
            }
        )) as ProposalStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployAssessmentStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "AssessmentStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("AssessmentStorage");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as AssessmentStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployVoteStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "VoteStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("VoteStorage");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as VoteStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployEvaluatorStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "EvaluatorStorage";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("EvaluatorStorage");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as EvaluatorStorage;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployReceptionController(accounts: IAccount, deployment: Deployments) {
    const contractName = "ReceptionController";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ReceptionController");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ReceptionController;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployAssessmentController(accounts: IAccount, deployment: Deployments) {
    const contractName = "AssessmentController";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("AssessmentController");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as AssessmentController;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployVoteController(accounts: IAccount, deployment: Deployments) {
    const contractName = "VoteController";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("VoteController");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as VoteController;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployParticipantManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "ParticipantManager";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ParticipantManager");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ParticipantManager;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployEvaluatorManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "EvaluatorManager";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("EvaluatorManager");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as EvaluatorManager;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function deployExecutionManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "ExecutionManager";
    console.log(`Deploy ${contractName}...`);

    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const factory = await ethers.getContractFactory("ExecutionManager");
        const contract = (await upgrades.deployProxy(factory.connect(accounts.deployer), [addressStorage.address], {
            initializer: "initialize",
            kind: "uups",
        })) as ExecutionManager;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    }
}

async function upgradeParticipantStorage(accounts: IAccount, deployment: Deployments) {
    const contractName = "ParticipantStorage";
    console.log(`Upgrade ${contractName}...`);

    const participantStorage = deployment.getContract("ParticipantStorage") as ParticipantStorage;
    if (participantStorage !== undefined) {
        const factory = await ethers.getContractFactory("ParticipantStorageV2");
        const upgraded = (await upgrades.upgradeProxy(participantStorage.address, factory)) as ParticipantStorageV2;
        await upgraded.deployed();

        expect(upgraded.address).to.equal(participantStorage.address);

        deployment.addContract(contractName, upgraded.address, upgraded);
        console.log(`Upgraded ${contractName} to ${upgraded.address}`);
    }
}

async function upgradeReceptionController(accounts: IAccount, deployment: Deployments) {
    const contractName = "ReceptionController";
    console.log(`Upgrade ${contractName}...`);

    const receptionController = deployment.getContract("ReceptionController") as ReceptionController;
    if (receptionController !== undefined) {
        const factory = await ethers.getContractFactory("ReceptionControllerV2");
        const upgraded = (await upgrades.upgradeProxy(receptionController.address, factory)) as ReceptionControllerV2;
        await upgraded.deployed();

        expect(upgraded.address).to.equal(receptionController.address);

        deployment.addContract(contractName, upgraded.address, upgraded);
        console.log(`Upgraded ${contractName} to ${upgraded.address}`);
    }
}

async function upgradeBudgetManager(accounts: IAccount, deployment: Deployments) {
    const contractName = "BudgetManager";
    console.log(`Upgrade ${contractName}...`);

    const budgetManager = deployment.getContract("BudgetManager") as BudgetManager;
    if (budgetManager !== undefined) {
        const factory = await ethers.getContractFactory("BudgetManagerV2");
        const upgraded = (await upgrades.upgradeProxy(budgetManager.address, factory)) as BudgetManagerV2;
        await upgraded.deployed();

        expect(upgraded.address).to.equal(budgetManager.address);

        deployment.addContract(contractName, upgraded.address, upgraded);
        console.log(`Upgraded ${contractName} to ${upgraded.address}`);
    }
}

async function upgradeVoteController(accounts: IAccount, deployment: Deployments) {
    const contractName = "VoteController";
    console.log(`Upgrade ${contractName}...`);

    const voteController = deployment.getContract("VoteController") as VoteController;
    if (voteController !== undefined) {
        const factory = await ethers.getContractFactory("VoteControllerV2");
        const upgraded = (await upgrades.upgradeProxy(voteController.address, factory)) as VoteControllerV2;
        await upgraded.deployed();

        expect(upgraded.address).to.equal(voteController.address);

        deployment.addContract(contractName, upgraded.address, upgraded);
        console.log(`Upgraded ${contractName} to ${upgraded.address}`);
    }
}
