import { ContractUtils } from "./ContractUtils";

export class ResponseMessage {
    static messages: Map<string, string> = new Map([
        // General (0000)
        ["0000", "Operation completed successfully."],

        // Input Validation (1001-1049)
        ["1001", "Invalid address: Address cannot be null or zero address."],
        ["1002", "Transfer failed: BOA transfer operation failed."],

        // Authorization & Access Control (1051-1100)
        ["1051", "Access denied: Caller must be Assessment Controller."],
        ["1052", "Access denied: Caller must be Reception Controller."],
        ["1053", "Access denied: Caller must be Vote Controller."],
        ["1061", "Access denied: Caller must be Participant Manager."],
        ["1062", "Access denied: Caller must be Budget Manager."],
        ["1063", "Access denied: Caller must be Execution Manager."],
        ["1066", "Access denied: Caller must be Proposal Storage."],
        ["1071", "Access denied: Caller must be authorized for final execution."],

        // Proposal Related (1101-1150)
        ["1101", "Proposal not found: No data exists for the given proposal ID."],
        ["1102", "Invalid index or range: Index out of bounds or range exceeds limits."],
        ["1103", "Invalid proposal ID: Proposal ID cannot be null."],
        ["1104", "Duplicate proposal ID: This proposal ID is already registered."],
        ["1105", "Invalid wallet address: Wallet address cannot be null."],
        ["1106", "Invalid proposal type: Proposal must be of type FUND."],
        ["1107", "Invalid period: Proposal must be in EXECUTION period."],
        ["1108", "Invalid execution state: Execution state must be NONE."],
        ["1109", "Invalid proposal fee: Insufficient fee amount provided."],

        // Participant Related (1151-1200)
        ["1151", "Invalid proposer: Address does not match the proposal creator."],
        ["1152", "Empty participant list: Cannot add empty participant list."],
        ["1153", "Invalid voter: Address is not a registered voter for this proposal."],
        ["1154", "Invalid validator key: Validator key cannot be empty."],
        ["1155", "Duplicate validator key: This validator key is already registered."],
        ["1156", "Duplicate participant: This address is already registered."],
        ["1157", "Invalid vote choice: Choice must be within valid range (0-2)."],
        ["1158", "Invalid assessment period: Period must be within allowed range."],
        ["1159", "Invalid vote period: Must be in vote period or within allowed range."],
        ["1160", "Invalid assessment period: The assessment period is already over"],
        ["1161", "Invalid vote period: The vote period is already over"],
        ["1170", "The voter registration period for the proposal has expired"],

        // Process State (1201-1250)
        ["1201", "Invalid description length: Description length exceeds maximum allowed."],
        ["1202", "Invalid participant: Must be a registered participant."],
        ["1203", "Invalid name: Name cannot be empty."],
        ["1204", "Invalid params: Parameters array cannot be empty."],
        ["1205", "Invalid state: Proposal state or execution state is not valid."],
        ["1206", "Invalid multiple: Multiple must be greater than zero."],
        ["1207", "Duplicate participant: Address already exists in the list."],
        ["1208", "Participant not found: Address is not in the participant list."],
        ["1209", "Unauthorized upgrade: Caller does not have upgrade privileges."],
        ["1210", "Invalid implementation: New implementation address is invalid."],
        ["1211", "Invalid title length: Title length exceeds maximum allowed."],

        // Validation Related (1251-1300)
        ["1251", "Maximum participants exceeded: Cannot add more participants."],
        ["1252", "Invalid validator key: Key length must be greater than zero."],
        ["1253", "Invalid validator key: Key length exceeds maximum allowed (100)."],

        // Fee Related (1301-1320)
        ["1301", "Insufficient fee: The provided fee amount is less than required."],

        // Execution Related (1321-1169)
        ["1321", "Invalid period transition: Cannot transition to the requested period."],
        ["1322", "Invalid execution state: Cannot transition to the requested state."],
        ["1323", "Invalid state transition: Cannot transition to the requested state."],

        // System State (1341-1360)
        ["1341", "System paused: Operations are temporarily suspended."],
        ["1342", "System active: Operations are currently running."],

        // Component Related (2001-2020)
        ["2001", "Invalid IssuedContract address"],
        ["2002", "Invalid assessment storage address"],
        ["2003", "Invalid param storage address"],
        ["2004", "Invalid participant storage address"],
        ["2005", "Invalid proposal storage address"],
        ["2006", "Invalid vote storage address"],
        ["2007", "Invalid assessment controller address"],
        ["2008", "Invalid reception controller address"],
        ["2009", "Invalid vote controller address"],
        ["2010", "Invalid budget manager address"],
        ["2011", "Invalid participant manager address"],
        ["2012", "Invalid execution manager address"],
        ["2013", "Invalid evaluator storage address"],
        ["2014", "Invalid evaluator manager address"],
    ]);

    public static getEVMErrorMessage(error: any): { code: number; error: any } {
        const code = ContractUtils.cacheEVMError(error);
        const message = ResponseMessage.messages.get(code);
        if (message !== undefined) {
            return { code: Number(code), error: { message } };
        }

        if (code !== "") {
            const defaultCode = "5000";
            const defaultMessage = code;
            if (defaultMessage !== undefined) {
                return { code: Number(defaultCode), error: { message: defaultMessage } };
            }
        } else if (ContractUtils.isErrorOfEVM(error)) {
            const defaultCode = "5000";
            const defaultMessage = error.reason ? error.reason : ResponseMessage.messages.get(defaultCode);
            if (defaultMessage !== undefined) {
                return { code: Number(defaultCode), error: { message: defaultMessage } };
            }
        } else if (error instanceof Error && error.message) {
            return { code: 9000, error: { message: error.message.substring(0, 64) } };
        }
        return { code: 9000, error: { message: "Unknown Error" } };
    }

    public static getErrorMessage(code: string, additional?: any): { code: number; error: any } {
        const message = ResponseMessage.messages.get(code);
        if (message !== undefined) {
            return { code: Number(code), error: { message, ...additional } };
        }
        return { code: 9000, error: { message: "Unknown Error" } };
    }
}
