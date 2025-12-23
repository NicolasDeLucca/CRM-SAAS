import { Enterprise } from "../../domain/enterprise.js";
import { IEnterpriseRepository } from "../interfaces/iEnterpriseRepository.js";
import prisma from "../../../../core/orm/prisma/prisma.js";

export class EnterpriseRepository implements IEnterpriseRepository {
    
    async create(enterpriseToCreate: Enterprise): Promise<Enterprise> {
        const { id, ...createData } = enterpriseToCreate;
        const createdEnterprise = await prisma.enterprise.create({
            data: createData,
        });
        return createdEnterprise as Enterprise;
    }

    async findByName(name: string): Promise<Enterprise | null> {
        const trimmedName = name.trim();
        const retrievedEnterprise = await prisma.enterprise.findFirst({
            where: {
                name: {
                    equals: trimmedName,
                    mode: 'insensitive'
                }
            }
        });
        return retrievedEnterprise as Enterprise | null;
    }

    async findById(id: number): Promise<Enterprise | null> {
      const retrievedEnterprise = await prisma.enterprise.findFirst({
          where: { id: id }
      });
      return retrievedEnterprise as Enterprise | null;
    }

    async findAll(): Promise<Enterprise[]> {
        const enterprises = await prisma.enterprise.findMany({
            orderBy: { name: 'asc' }
        });
        return enterprises as Enterprise[];
    }

    async updateLogo(id: number, logoUrl: string): Promise<void> {
        await prisma.enterprise.update({
            where: { id: id },
            data: { logo: logoUrl }
        });
    }

    async getEnterpriseIdsByUserId(userId: number): Promise<number[]> {
        const ownedEnterprises = await prisma.enterprise.findMany({
            where: { ownerId: userId },
            select: { id: true }
        });

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { enterpriseId: true }
        });

        const enterpriseIds = new Set<number>();
        
        ownedEnterprises.forEach(enterprise => enterpriseIds.add(enterprise.id));
        
        if (user?.enterpriseId) {
            enterpriseIds.add(user.enterpriseId);
        }

        return Array.from(enterpriseIds);
    }
   
}