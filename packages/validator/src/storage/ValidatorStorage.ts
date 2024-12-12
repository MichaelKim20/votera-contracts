export interface IValidatorData {
    voter: string;
    validatorKey: string;
}

export interface IChangedValidatorData {
    added: IValidatorData[];
    removed: IValidatorData[];
}

export class ValidatorStorage {
    public validators: IValidatorData[];

    constructor() {
        this.validators = [];
    }

    public update(newValidators: IValidatorData[]) {
        this.validators = [];
        this.validators.push(...newValidators);
    }

    public createChangedValidators(currents: IValidatorData[]): IChangedValidatorData {
        const added: IValidatorData[] = [];
        const removed: IValidatorData[] = [];
        for (const elem of currents) {
            if (this.validators.find((m) => m.validatorKey === elem.validatorKey) === undefined) {
                added.push(elem);
            }
        }
        for (const elem of this.validators) {
            if (currents.find((m) => m.validatorKey === elem.validatorKey) === undefined) {
                removed.push(elem);
            }
        }
        return { added, removed };
    }

    public applyChangedValidators(changed: IChangedValidatorData): void {
        for (const elem of changed.added) {
            if (this.validators.find((m) => m.validatorKey === elem.validatorKey) === undefined) {
                this.validators.push(elem);
            }
        }
        for (const elem of changed.removed) {
            const idx = this.validators.findIndex((m) => m.validatorKey === elem.validatorKey);
            if (idx >= 0) this.validators.splice(idx, 1);
        }

        this.validators.sort((a: IValidatorData, b: IValidatorData) => {
            return a.voter.localeCompare(b.voter);
        });
    }
}
