import { OpportunityStage } from "./stage.js";

export class Lead {
    constructor(
        public id: number | null,
        public accountId: number,
        public description: string,
        public stage: OpportunityStage,
        public estimatedValue?: number,
        public expectedCloseDate?: Date
    ){}
}   