export class ResponseMessage {
    static messages: Map<string, string> = new Map([
        ["0000", "Success"],
        ["2001", "Failed to check the validity of parameters"],
        ["2002", "Only PDF file can be uploaded"],
    ]);

    public static getErrorMessage(code: string, additional?: any): { code: number; error: any } {
        const message = ResponseMessage.messages.get(code);
        if (message !== undefined) {
            return { code: Number(code), error: { message, ...additional } };
        }
        return { code: 9000, error: { message: "Unknown Error" } };
    }
}
