import { Lead } from "../domain/lead.js";
import { OpportunityStage } from "../domain/stage.js";

export class LeadCreateInDto {
    constructor(
        public accountId: number,
        public description: string,
        public stage: string,
        public estimatedValue?: number,
        public expectedCloseDate?: string
    ){}

    static toDto(lead: Lead | any): LeadCreateInDto {
        return new LeadCreateInDto(
            lead.accountId,
            lead.description,
            lead.stage,
            lead.estimatedValue,
            lead.expectedCloseDate
        );
    }

    public toEntity(): Lead {
        return new Lead(
            null,
            this.accountId,
            this.description,
            this.stage as OpportunityStage,
            this.estimatedValue,
            this.expectedCloseDate ? new Date(this.expectedCloseDate) : undefined
        );
    }
}

export class LeadCreateOutDto {
    constructor(
        public id: number | null,
        public description: string,
        public stage: OpportunityStage,
        public estimatedValue?: number,
        public expectedCloseDate?: string,
        public accountId?: number
    ){}

    public static toDto(lead: Lead | any): LeadCreateOutDto {
        return new LeadCreateOutDto(
            lead.id,
            lead.description,
            lead.stage,
            lead.estimatedValue,
            lead.expectedCloseDate,
            lead.accountId
        );
    }
}

export class LeadUpdateInDto {
    constructor(
        public description?: string,
        public stage?: OpportunityStage,
        public estimatedValue?: number,
        public expectedCloseDate?: Date
    ) {}

    static toDto(body: any): LeadUpdateInDto {
        // Convert expectedCloseDate to ISO format if present
        let expectedCloseDate = body.expectedCloseDate;
        if (expectedCloseDate && !expectedCloseDate.includes('T')) {
            expectedCloseDate = expectedCloseDate + 'T00:00:00.000Z';
        }
        
        return new LeadUpdateInDto(
            body.description,
            body.stage,
            body.estimatedValue,
            expectedCloseDate ? new Date(expectedCloseDate) : undefined
        );
    }

    public toEntity(leadId: number, accountId: number): Lead {
        return new Lead(
            leadId,
            accountId,
            this.description || "",
            this.stage || OpportunityStage.Preparation,
            this.estimatedValue,
            this.expectedCloseDate
        );
    }
}

// Para listas, usar directamente Lead[] en lugar de DTOs específicos
export class LeadDto {
    constructor(
        public id: number | null,
        public accountId: number,
        public description: string,
        public stage: OpportunityStage,
        public estimatedValue?: number,
        public expectedCloseDate?: string | Date
    ) {}

    static toDto(lead: Lead | any): LeadDto {
        return new LeadDto(
            lead.id,
            lead.accountId,
            lead.description,
            lead.stage,
            lead.estimatedValue,
            lead.expectedCloseDate
        );
    }
}