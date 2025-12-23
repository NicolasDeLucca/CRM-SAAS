import prisma from "../../../../core/orm/prisma/prisma.js";

import { Lead } from "../../domain/lead.js";
import { StageChange } from "../../domain/stage_change.js";
import { ILeadRepository } from "../interfaces/iLeadRepository.js";
import { OpportunityStage } from "../../domain/stage.js";
import { TopAccount, StageChangeRecord } from "../../services/interfaces/iAnalyticsService.js";

export class LeadRepository implements ILeadRepository {

    async create(leadToCreate: Lead): Promise<Lead> {
        const { id, ...createData } = leadToCreate;
        const createdLead = await prisma.lead.create({
            data: createData
        });
        return this.parseDbLeadToDomain(createdLead);
    }

    async updateLeadStage(leadStageToUpdate: StageChange): Promise<StageChange> {
        const { id, ...createData} = leadStageToUpdate;
        const updatedLead = await prisma.lead.update({
            where: { id : leadStageToUpdate.leadId },
            data: { stage: leadStageToUpdate.toStage }
        });
        createData.changedAt = updatedLead.updatedAt;
        const createdLeadStage = await prisma.stageChange.create({
            data: createData
        });
        return createdLeadStage as StageChange;
    }

    async updateLeadsByAccountId(accountId: number, stage: string): Promise<void> {
        await prisma.lead.updateMany({
            where: { accountId: accountId },
            data: { stage: stage as OpportunityStage }
        });
    }

    async findById(id: number): Promise<Lead | null> {
        const retrievedLead = await prisma.lead.findFirst({
            where: { id: id }
        });
        return retrievedLead as Lead | null;
    }

    async update(id: number, leadUpdate: Lead): Promise<Lead> {
        const { id: leadId, ...updateData } = leadUpdate;
        const updatedLead = await prisma.lead.update({
            where: { id: id },
            data: updateData
        });
        return this.parseDbLeadToDomain(updatedLead);
    }

    async findAll(): Promise<Lead[]> {
        const retrievedLeads = await prisma.lead.findMany();
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async findAllPaginated(offset: number, limit: number): Promise<Lead[]> {
        const retrievedLeads = await prisma.lead.findMany({
            skip: offset,
            take: limit,
            orderBy: { id: 'desc' }
        });
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async countAll(): Promise<number> {
        return await prisma.lead.count();
    }

    async findByEnterprise(enterpriseId: number): Promise<Lead[]> {
        const retrievedLeads = await prisma.lead.findMany({
            include: {
                account: true
            },
            where: {
                account: {
                    enterpriseId: enterpriseId
                }
            }
        });
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async findByEnterprisePaginated(enterpriseId: number, offset: number, limit: number): Promise<Lead[]> {
        const retrievedLeads = await prisma.lead.findMany({
            include: {
                account: true
            },
            where: {
                account: {
                    enterpriseId: enterpriseId
                }
            },
            skip: offset,
            take: limit,
            orderBy: { id: 'desc' }
        });
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async countByEnterprise(enterpriseId: number): Promise<number> {
        return await prisma.lead.count({
            where: {
                account: {
                    enterpriseId: enterpriseId
                }
            }
        });
    }

    async findLeadsThatTransitionedToStageInPeriod(stage: string, startDate: Date, endDate: Date): Promise<Lead[]> {
        const stageChanges = await prisma.stageChange.findMany({
            where: {
                toStage: stage as OpportunityStage,
                changedAt: {
                    gte: startDate,
                    lte: endDate
                }
            },
            select: {
                leadId: true
            }
        });
        const leadIds = stageChanges.map(sc => sc.leadId);
        if (leadIds.length === 0) {
            return [];
        }
        const retrievedLeads = await prisma.lead.findMany({
            where: {
                id: {
                    in: leadIds
                }
            }
        });
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async findLeadsThatTransitionedToStageInPeriodByEnterprise(stage: string, startDate: Date, endDate: Date, enterpriseId: number): Promise<Lead[]> {
        const stageChanges = await prisma.stageChange.findMany({
            where: {
                toStage: stage as OpportunityStage,
                changedAt: {
                    gte: startDate,
                    lte: endDate
                },
                lead: {
                    account: {
                        enterpriseId: enterpriseId
                    }
                }
            },
            select: {
                leadId: true
            }
        });
        const leadIds = stageChanges.map(sc => sc.leadId);
        if (leadIds.length === 0) {
            return [];
        }
        const retrievedLeads = await prisma.lead.findMany({
            where: {
                id: {
                    in: leadIds
                }
            }
        });
        return await Promise.all(retrievedLeads.map(
            (lead) => this.parseDbLeadToDomain(lead)
        ));
    }

    async getTopAccountsBySales(enterpriseId: number, limit: number): Promise<TopAccount[]> {
        const result = await prisma.account.findMany({
            where: {
                enterpriseId: enterpriseId,
                isDeleted: false
            },
            include: {
                leads: {
                    where: {
                        stage: 'sale'
                    },
                    select: {
                        estimatedValue: true
                    }
                }
            }
        });

        const accountsWithSales = result
            .map(account => ({
                id: account.id,
                name: account.name,
                salesCount: account.leads.length,
                totalSales: account.leads.reduce((sum, lead) => {
                    return sum + (lead.estimatedValue ? parseFloat(lead.estimatedValue.toString()) : 0);
                }, 0)
            }))
            .filter(account => account.salesCount > 0)
            .sort((a, b) => b.totalSales - a.totalSales)
            .slice(0, limit);

        return accountsWithSales;
    }

    async getStageChangesByPeriod(
        enterpriseId: number,
        stage: string,
        fromDate: Date,
        toDate: Date
    ): Promise<StageChangeRecord[]> {
        const stageChanges = await prisma.stageChange.findMany({
            where: {
                toStage: stage as OpportunityStage,
                changedAt: {
                    gte: fromDate,
                    lte: toDate
                },
                lead: {
                    account: {
                        enterpriseId: enterpriseId
                    }
                }
            },
            include: {
                lead: {
                    include: {
                        account: {
                            select: {
                                name: true
                            }
                        }
                    }
                },
                changer: {
                    select: {
                        email: true
                    }
                }
            },
            orderBy: {
                changedAt: 'desc'
            }
        });

        return stageChanges.map(change => ({
            id: change.id,
            leadId: change.leadId,
            leadDescription: change.lead.description,
            accountName: change.lead.account.name,
            fromStage: change.fromStage,
            toStage: change.toStage,
            description: change.description,
            changedBy: change.changer.email,
            changedAt: change.changedAt
        }));
    }

    async parseDbLeadToDomain(dbLead: any): Promise<Lead> {
        const stageValue = dbLead.stage.toLowerCase();
        let opportunityStage: OpportunityStage;
        switch (stageValue) {
            case 'preparation':
                opportunityStage = OpportunityStage.Preparation;
                break;
            case 'presentation':
                opportunityStage = OpportunityStage.Presentation;
                break;
            case 'negotiation':
                opportunityStage = OpportunityStage.Negotiation;
                break;
            case 'sale':
                opportunityStage = OpportunityStage.Sale;
                break;
            case 'no_sale':
                opportunityStage = OpportunityStage.NoSale;
                break;
            default:
                opportunityStage = OpportunityStage.Preparation;
        }
        return new Lead(
            dbLead.id,
            dbLead.accountId,
            dbLead.description,
            opportunityStage,
            dbLead.estimatedValue ? parseFloat(dbLead.estimatedValue.toString()) : undefined,
            dbLead.expectedCloseDate ?? undefined
        );
    }
    
}