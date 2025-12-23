import { Account } from "../../domain/account.js";
import prisma from "../../../../core/orm/prisma/prisma.js";
import { IAccountRepository } from "../interfaces/iAccountRepository.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export class AccountRepository implements IAccountRepository {

    async create(accountToCreate: Account): Promise<Account> {
        const { id, ...createData } = accountToCreate;
        const createdAccount = await prisma.account.create({
             data: createData,
        });
        return createdAccount as Account;
    }

    async update(accountToUpdate: Account): Promise<Account> {
        const { id, ...updateData } = accountToUpdate;
        const updatedAccount = await prisma.account.update({
            where: { id: id! },
            data: updateData,
        });
        return updatedAccount as Account;
    }

    async findById(id: number): Promise<Account | null> {
        const retrievedAccount = await prisma.account.findFirst({
            where: { id, isDeleted: false },
        });
        return retrievedAccount as Account | null;
    }

    async findByName(name: string, enterpriseId: number): Promise<Account | null> {
        const retrievedAccount = await prisma.account.findFirst({
            where: { 
                name: name,
                enterpriseId: enterpriseId,
                isDeleted: false
            }
        });
        return retrievedAccount as Account | null;
    }

    async findAll(): Promise<Account[]> {
        const retrievedAccounts = await prisma.account.findMany({
            where: { isDeleted: false }
        });
        return retrievedAccounts as Account[];
    }

    async findByEnterprise(enterpriseId: number): Promise<Account[]> {
        const retrievedAccounts = await prisma.account.findMany({
            where: { 
                enterpriseId: enterpriseId,
                isDeleted: false 
            }
        });
        return retrievedAccounts as Account[];
    }

    async findAllTop(): Promise<Account[]> {
        const saleStage = 'sale' as const; 
        const topAccountsRaw = await prisma.$queryRaw<{
            id: number;
            name: string;
            enterpriseId: number;
            sale_leads_count: bigint;
        }[]>`
            SELECT
                "Account"."id",
                "Account"."name",
                "Account"."enterpriseId",
                COUNT(CASE WHEN "Lead"."stage"::text = ${saleStage} THEN 1 ELSE NULL END) AS sale_leads_count
            FROM 
                "Account"
            INNER JOIN "Lead" ON "Account"."id" = "Lead"."accountId"
            WHERE
                "Account"."isDeleted" = FALSE
            GROUP BY 
                "Account"."id", "Account"."name"
            HAVING 
                COUNT(CASE WHEN "Lead"."stage"::text = ${saleStage} THEN 1 ELSE NULL END) > 0
            ORDER BY 
                sale_leads_count DESC
            LIMIT 3;
        `;
        return topAccountsRaw.map(record => new Account(
            record.id,
            record.name,
            record.enterpriseId
        )); 
    }

    async findTopByEnterprise(enterpriseId: number): Promise<Account[]> {
        const saleStage = 'sale' as const; 
        const topAccountsRaw = await prisma.$queryRaw<{
            id: number;
            name: string;
            enterpriseId: number;
            sale_leads_count: bigint;
        }[]>`
            SELECT
                "Account"."id",
                "Account"."name",
                "Account"."enterpriseId",
                COUNT(CASE WHEN "Lead"."stage"::text = ${saleStage} THEN 1 ELSE NULL END) AS sale_leads_count
            FROM 
                "Account"
            INNER JOIN "Lead" ON "Account"."id" = "Lead"."accountId"
            WHERE
                "Account"."isDeleted" = FALSE
                AND "Account"."enterpriseId" = ${enterpriseId}
            GROUP BY 
                "Account"."id", "Account"."name"
            HAVING 
                COUNT(CASE WHEN "Lead"."stage"::text = ${saleStage} THEN 1 ELSE NULL END) > 0
            ORDER BY 
                sale_leads_count DESC
            LIMIT 3;
        `;
        return topAccountsRaw.map(record => new Account(
            record.id,
            record.name,
            record.enterpriseId
        )); 
    }

    async findAllPaginated(params: PaginationParams): Promise<PaginatedResult<Account>> {
        const page = params.page || 1;
        const size = params.size || 10;
        const skip = (page - 1) * size;

        const [accounts, total] = await Promise.all([
            prisma.account.findMany({
                where: { isDeleted: false },
                skip,
                take: size,
                orderBy: { id: 'desc' }
            }),
            prisma.account.count({
                where: { isDeleted: false }
            })
        ]);

        const totalPages = Math.ceil(total / size);

        return {
            content: accounts as Account[],
            totalElements: total,
            totalPages,
            currentPage: page,
            pageSize: size,
            hasNext: page < totalPages,
            hasPrevious: page > 1
        };
    }

    async findByEnterprisePaginated(enterpriseId: number, params: PaginationParams): Promise<PaginatedResult<Account>> {
        const page = params.page || 1;
        const size = params.size || 10;
        const skip = (page - 1) * size;

        const [accounts, total] = await Promise.all([
            prisma.account.findMany({
                where: { 
                    enterpriseId,
                    isDeleted: false 
                },
                skip,
                take: size,
                orderBy: { id: 'desc' }
            }),
            prisma.account.count({
                where: { 
                    enterpriseId,
                    isDeleted: false 
                }
            })
        ]);

        const totalPages = Math.ceil(total / size);

        return {
            content: accounts as Account[],
            totalElements: total,
            totalPages,
            currentPage: page,
            pageSize: size,
            hasNext: page < totalPages,
            hasPrevious: page > 1
        };
    }    
}
