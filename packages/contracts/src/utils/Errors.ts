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

        // Process State (1120-1149)
        ["1124", "Invalid proposal state: Proposal is not in the correct state."],

        // Security & Upgrade (1128-1139)
        ["1128", "Unauthorized upgrade: Caller does not have upgrade privileges."],
        ["1129", "Invalid implementation: New implementation address is invalid."],
        ["1130", "Duplicate signature: This address has already signed."],

        // System State (1180-1199)
        ["1181", "System paused: Operations are temporarily suspended."],
        ["1182", "System active: Operations are currently running."],

        // Execution Transition (1160-1169)
        ["1162", "Invalid execution transition: Execution failed and state was reverted."],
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
