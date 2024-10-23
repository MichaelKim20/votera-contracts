import { ContractUtils } from "../src/utils/ContractUtils";

describe("Test for Utils", () => {
    it("getFileHash", async () => {
        const res = await ContractUtils.getFileHash("./tests/helper/proposal.pdf");
        console.log(res);
    });

    it("readFile", async () => {
        const data = ContractUtils.readFile("./tests/helper/proposal.pdf");
        const res = ContractUtils.getHash(data);
        console.log(res);
    });
});
