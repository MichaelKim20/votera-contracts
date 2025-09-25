import "@nomiclabs/hardhat-ethers";
import "@nomiclabs/hardhat-waffle";
import "@openzeppelin/hardhat-upgrades";
import { HardhatAccount } from "../../src/HardhatAccount";
import { Amount, BOACoin } from "../../src/utils/Amount";
import {
    AddressStorage,
    AssessmentController,
    AssessmentStorage,
    BudgetManager,
    EvaluatorManager,
    EvaluatorStorage,
    ExecutionManager,
    IssuedContract,
    ParamStorage,
    ParticipantManager,
    ParticipantStorage,
    ProposalStorage,
    ReceptionController,
    VoteController,
    VoteStorage,
} from "../../typechain-types";

import { BaseContract, Wallet } from "ethers";
import { ethers, upgrades } from "hardhat";

import * as fs from "fs";

export const ISSUED_CONTRACT_ADDRESSES: { [key: string]: string } = {
    2151: "0x71D208bfd49375285301343C719e1EA087c87b43",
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
    let contract: IssuedContract;
    if (!ISSUED_CONTRACT_ADDRESSES[deployment.chainId]) {
        console.log(`Deploy ${contractName}...`);

        const factory = await ethers.getContractFactory("IssuedContract");
        contract = (await factory.connect(accounts.commons_budget_contract_owner).deploy()) as IssuedContract;
        await contract.deployed();
        await contract.deployTransaction.wait();

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Deployed ${contractName} to ${contract.address}`);
    } else {
        console.log(`Attach ${contractName}...`);
        const factory = await ethers.getContractFactory("IssuedContract");
        contract = factory.attach(ISSUED_CONTRACT_ADDRESSES[deployment.chainId]) as IssuedContract;

        deployment.addContract(contractName, contract.address, contract);
        console.log(`Attached ${contractName} to ${contract.address}`);
    }
    const addressStorage = deployment.getContract("AddressStorage") as AddressStorage;
    if (addressStorage !== undefined) {
        const tx = await addressStorage.connect(accounts.deployer).setAddress("IssuedContract", contract.address);
        await tx.wait();
    }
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
            const tx = await issuedContract
                .connect(accounts.commons_budget_contract_owner)
                .setCommonsBudgetAddress(contract.address);
            console.log(`Set CommonsBudget Address to ${contract.address} (tx: ${tx.hash})...`);
            await tx.wait();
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
                { minAssessmentDays: 1, maxAssessmentDays: 100, minVoteDays: 1, maxVoteDays: 100, units: 60 },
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
        const contract = (await upgrades.deployProxy(
            factory.connect(accounts.participant_manager_contract_owner),
            [addressStorage.address],
            {
                initializer: "initialize",
                kind: "uups",
            }
        )) as ParticipantManager;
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
        const contract = (await upgrades.deployProxy(
            factory.connect(accounts.evaluator_manager_contract_owner),
            [addressStorage.address],
            {
                initializer: "initialize",
                kind: "uups",
            }
        )) as EvaluatorManager;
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

async function addParticipant(accounts: IAccount, deployment: Deployments) {
    console.log(`Add Participant...`);
    const participantManager = deployment.getContract("ParticipantManager") as ParticipantManager;
    if (participantManager !== undefined) {
        const size = 12;
        let page = 0;
        const maxPage = Math.round(Math.ceil(accounts.validators.length / 12));
        for (let idx = 0; idx < accounts.validators.length; idx += size) {
            console.log(`Adding participant validator ${page + 1}/${maxPage}...`);
            await (
                await participantManager
                    .connect(accounts.participant_manager_contract_owner)
                    .addParticipants(accounts.validators.slice(idx, idx + size))
            ).wait();
            page++;
        }
    }
}

async function addEvaluator(accounts: IAccount, deployment: Deployments) {
    console.log(`Add Evaluator...`);
    const evaluatorManager = deployment.getContract("EvaluatorManager") as EvaluatorManager;
    if (evaluatorManager !== undefined) {
        const size = 12;
        for (let idx = 0; idx < accounts.evaluators.length; idx += size) {
            await (
                await evaluatorManager
                    .connect(accounts.evaluator_manager_contract_owner)
                    .addMembers(accounts.evaluators.slice(idx, idx + size).map((m) => m.address))
            ).wait();
        }
    }
}

async function depositCommonsBudget(accounts: IAccount, deployment: Deployments) {
    console.log(`Deposit CommonsBudget...`);
    const contract = deployment.getContract("IssuedContract") as ParticipantManager;
    if (contract !== undefined) {
        await (
            await accounts.commons_budget_contract_owner.sendTransaction({
                to: contract.address,
                value: Amount.make("1000000000", 18).value,
            })
        ).wait();
        const balance = new BOACoin(await ethers.provider.getBalance(contract.address));
        console.log(`Balance of Issued Contract: ${balance.toDisplayString(true, 2)}`);
    }
}

async function main() {
    const network = await ethers.provider.getNetwork();
    const chainId = network.chainId;
    const deployments = new Deployments(chainId);

    deployments.addDeployer(deployAddressStorage);
    deployments.addDeployer(deployIssuedContract);
    deployments.addDeployer(deployBudgetManager);
    deployments.addDeployer(deployParamStorage);
    deployments.addDeployer(deployParticipantStorage);
    deployments.addDeployer(deployEvaluatorStorage);
    deployments.addDeployer(deployProposalStorage);
    deployments.addDeployer(deployAssessmentStorage);
    deployments.addDeployer(deployVoteStorage);
    deployments.addDeployer(deployReceptionController);
    deployments.addDeployer(deployAssessmentController);
    deployments.addDeployer(deployVoteController);
    deployments.addDeployer(deployParticipantManager);
    deployments.addDeployer(deployExecutionManager);
    deployments.addDeployer(deployEvaluatorManager);

    deployments.addDeployer(addParticipant);
    deployments.addDeployer(addEvaluator);
    deployments.addDeployer(depositCommonsBudget);

    await deployments.loadContractInfo();

    await deployments.doDeploy();

    deployments.saveContractInfo();
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
