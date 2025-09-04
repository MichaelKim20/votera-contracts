export interface IStorageManager {
    setTest(value: boolean): any;
    add(network: string, data: string | Buffer, filename: string): Promise<string>;
    exists(network: string, filename: string): Promise<boolean>;
}
