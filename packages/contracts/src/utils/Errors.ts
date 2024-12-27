import { ContractUtils } from "./ContractUtils";

export class ResponseMessage {
    static messages: Map<string, string> = new Map([
        // General (0000)
        ["0000", "Operation completed successfully."],

        // Input Validation (1001-1049)
        ["1001", "Invalid address: Address cannot be null or zero address."],

        // Authorization & Access Control (1050-1099)
        ["1051", "Access denied: Caller must be Assessment Controller."],
        ["1052", "Access denied: Caller must be Reception Controller."],
        ["1053", "Access denied: Caller must be Vote Controller."],
        ["1054", "Access denied: Caller must be a Controller."],
        ["1061", "Access denied: Caller must be Participant Manager."],
        ["1062", "Access denied: Caller must be Budget Manager."],
        ["1063", "Access denied: Caller must be Execution Manager."],
        ["1066", "Access denied: Caller must be Proposal Storage."],
        ["1071", "Access denied: Caller must be authorized for final execution."],

        // Proposal Related (1100-1149)
        ["1101", "Proposal not found: No data exists for the given proposal ID."],
        ["1102", "Index out of bounds: The requested index exceeds array limits."],
        ["1103", "Invalid proposal ID: Proposal ID cannot be null."],
        ["1104", "Duplicate proposal ID: This proposal ID is already registered."],
        ["1105", "Invalid wallet address: Wallet address cannot be null."],
        ["1106", "Invalid withdrawal: Only approved business proposals can be withdrawn."],
        ["1107", "Incomplete voting: The voting period has not ended yet."],
        ["1108", "Already withdrawn: The funds have already been withdrawn."],
        ["1109", "Invalid system proposal: This proposal cannot modify system parameters."],
        ["1110", "Invalid proposer: Proposer's wallet address cannot be null."],
        ["1111", "Invalid proposal type: The specified proposal type is not supported."],
        ["1112", "Unauthorized voter: Only validators can participate in voting."],
        ["1113", "Unauthorized writer: Only validators can write assessment comments."],
        ["1115", "Invalid assessment score: Assessment scores must be within valid range."],
        ["1116", "Invalid vote choice: Vote selection must be valid."],
        ["1117", "Invalid assessment period: The specified period is not valid."],
        ["1118", "Invalid vote period: The specified period is not valid."],
        ["1119", "Invalid message length: Message exceeds maximum length."],

        // Process State (1120-1149)
        ["1120", "Invalid timing: Not in assessment period."],
        ["1121", "Unauthorized participant: Address is not registered as a participant."],
        ["1122", "Invalid parameter: Parameter name cannot be empty."],
        ["1123", "Invalid parameters: Parameter list cannot be empty."],
        ["1124", "Invalid proposal state: Proposal is not in the correct state."],
        ["1125", "Invalid multiple value: Multiple value must be greater than zero."],
        ["1126", "Duplicate participant: Participant already exists in the system."],
        ["1127", "Participant not found: The specified participant does not exist."],

        // Security & Upgrade (1128-1139)
        ["1128", "Unauthorized upgrade: Caller does not have upgrade privileges."],
        ["1129", "Invalid implementation: New implementation address is invalid."],
        ["1130", "Duplicate signature: This address has already signed."],
        ["1132", "Insufficient signatures: More signatures required for approval."],
        ["1133", "Participant limit exceeded: Maximum number of participants reached."],
        ["1134", "Invalid validator key: Validator key cannot be empty."],
        ["1135", "Invalid validator key: Key length exceeds maximum limit."],

        // Transaction & Cost Related (1150-1169)
        ["1150", "Transaction failed: Vote cost transfer unsuccessful."],
        ["1160", "Invalid period transition: Current proposal period cannot be changed."],
        ["1161", "Invalid execution transition: Current execution state cannot be changed."],
        ["1162", "Invalid proposal transition: Current proposal state cannot be changed."],

        // Query Errors (1170-1179)
        ["1170", "Query failed: Unable to retrieve assessment result."],
        ["1171", "Query failed: Unable to retrieve vote result."],

        // System State (1180-1199)
        ["1181", "System paused: Operations are temporarily suspended."],
        ["1182", "System active: Operations are currently running."],

        // Contract Address Validation (2000-2099)
        ["2001", "Invalid contract: IssuedContract address is invalid."],
        ["2002", "Invalid contract: Assessment storage address is invalid."],
        ["2003", "Invalid contract: Parameter storage address is invalid."],
        ["2004", "Invalid contract: Participant storage address is invalid."],
        ["2005", "Invalid contract: Proposal storage address is invalid."],
        ["2006", "Invalid contract: Vote storage address is invalid."],
        ["2007", "Invalid contract: Assessment controller address is invalid."],
        ["2008", "Invalid contract: Reception controller address is invalid."],
        ["2009", "Invalid contract: Vote controller address is invalid."],
        ["2010", "Invalid contract: Budget manager address is invalid."],
        ["2011", "Invalid contract: Participant manager address is invalid."],
        ["2012", "Invalid contract: Execution manager address is invalid."]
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
