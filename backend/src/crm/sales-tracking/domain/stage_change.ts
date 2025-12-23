import { OpportunityStage } from "./stage.js"

export class StageChange {
    constructor(
        public id: number | null,
        public fromStage: OpportunityStage | null,
        public toStage: OpportunityStage,
        public description: string,
        public leadId: number,
        public changedById: number,
        public changedAt?: Date
    ) {}
}
