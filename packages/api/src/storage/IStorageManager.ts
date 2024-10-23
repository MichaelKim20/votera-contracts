export interface IStorageManager {
    setTest(value: boolean): any;
    add(data: string | Buffer, filename: string): Promise<string>;
    exists(filename: string): Promise<boolean>;
}
