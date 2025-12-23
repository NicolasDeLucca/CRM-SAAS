import { StageChange } from "../domain/stage_change.js";
import { OpportunityStage } from "../domain/stage.js";

class LeadStageChangeInCreateDto {
    constructor(
        public toStage: string,
        public description: string
    ) {}

    static toDto(body: any): LeadStageChangeInCreateDto {
        return new LeadStageChangeInCreateDto(
            body.toStage,
            body.description
        );
    }

    public toEntity(fromStage: string, leadId: number, authenticatedUserId: number): StageChange {
        return new StageChange(
            null,
            fromStage as OpportunityStage | null,
            this.toStage as OpportunityStage,
            this.description,
            leadId,
            authenticatedUserId
        );
    }
}

class LeadStageChangeOutCreateDto {
    constructor(
        public id: number | null,
        public fromStage: string | null,
        public toStage: string,
        public description: string,
        public leadId: number,
        public changedById: number,
        public changedAt: string | null
    ) {}

    public static toDto(stageChange: StageChange): LeadStageChangeOutCreateDto {
        return new LeadStageChangeOutCreateDto(
            stageChange.id,
            stageChange.fromStage,
            stageChange.toStage,
            stageChange.description,
            stageChange.leadId,
            stageChange.changedById,
            stageChange.changedAt ? stageChange.changedAt.toISOString() : null
        );
    }
}

export { LeadStageChangeInCreateDto, LeadStageChangeOutCreateDto };
