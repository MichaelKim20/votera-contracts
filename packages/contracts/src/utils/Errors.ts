import { ContractUtils } from "./ContractUtils";

export class ResponseMessage {
    static messages: Map<string, string> = new Map([
        // General (0000)
        ["0000", "Operation completed successfully."],

        // Input Validation (1001-1049)
        ["1001", "Invalid address: Address cannot be null or zero address."],
        ["1002", "Transfer failed: BOA transfer operation failed."],

        // Authorization & Access Control (1050-1099)
        ["1051", "Access denied: Caller must be Assessment Controller."],
        ["1052", "Access denied: Caller must be Reception Controller."],
        ["1053", "Access denied: Caller must be Vote Controller."],
        ["1061", "Access denied: Caller must be Participant Manager."],
        ["1062", "Access denied: Caller must be Budget Manager."],
        ["1063", "Access denied: Caller must be Execution Manager."],
        ["1066", "Access denied: Caller must be Proposal Storage."],
        ["1071", "Access denied: Caller must be authorized for final execution."],

        // Proposal Related (1100-1109)
        ["1101", "Proposal not found: No data exists for the given proposal ID."],
        ["1102", "Invalid index or range: Index out of bounds or range exceeds limits."],
        ["1103", "Invalid proposal ID: Proposal ID cannot be null."],
        ["1104", "Duplicate proposal ID: This proposal ID is already registered."],
        ["1105", "Invalid wallet address: Wallet address cannot be null."],
        ["1106", "Invalid proposal type: Proposal must be of type FUND."],
        ["1107", "Invalid period: Proposal must be in EXECUTION period."],
        ["1108", "Invalid execution state: Execution state must be NONE."],
        ["1109", "Invalid proposal fee: Insufficient fee amount provided."],

        // Participant Related (1110-1119)
        ["1110", "Invalid proposer: Address does not match the proposal creator."],
        ["1111", "Empty participant list: Cannot add empty participant list."],
        ["1112", "Invalid voter: Address is not a registered voter for this proposal."],
        ["1113", "Invalid validator key: Validator key cannot be empty."],
        ["1114", "Duplicate validator key: This validator key is already registered."],
        ["1115", "Duplicate participant: This address is already registered."],
        ["1116", "Invalid vote choice: Choice must be within valid range (0-2)."],
        ["1117", "Invalid assessment period: Period must be within allowed range."],
        ["1118", "Invalid vote period: Must be in VOTE period or within allowed range."],
        ["1119", "Invalid title length: Title length exceeds maximum allowed."],

        // Process State (1120-1129)
        ["1120", "Invalid description length: Description length exceeds maximum allowed."],
        ["1121", "Invalid participant: Must be a registered participant."],
        ["1122", "Invalid name: Name cannot be empty."],
        ["1123", "Invalid params: Parameters array cannot be empty."],
        ["1124", "Invalid state: Proposal state or execution state is not valid."],
        ["1125", "Invalid multiple: Multiple must be greater than zero."],
        ["1126", "Duplicate participant: Address already exists in the list."],
        ["1127", "Participant not found: Address is not in the participant list."],
        ["1128", "Unauthorized upgrade: Caller does not have upgrade privileges."],
        ["1129", "Invalid implementation: New implementation address is invalid."],

        // Validation Related (1130-1139)
        ["1133", "Maximum participants exceeded: Cannot add more participants."],
        ["1134", "Invalid validator key: Key length must be greater than zero."],
        ["1135", "Invalid validator key: Key length exceeds maximum allowed (100)."],

        // Fee Related (1150-1159)
        ["1150", "Insufficient fee: The provided fee amount is less than required."],

        // Execution Related (1160-1169)
        ["1160", "Invalid period transition: Cannot transition to the requested period."],
        ["1161", "Invalid execution state: Cannot transition to the requested state."],
        ["1162", "Invalid state transition: Cannot transition to the requested state."],

        // System State (1180-1199)
        ["1181", "System paused: Operations are temporarily suspended."],
        ["1182", "System active: Operations are currently running."],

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
