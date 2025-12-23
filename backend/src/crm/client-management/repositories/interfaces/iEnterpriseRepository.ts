import { Enterprise } from "../../domain/enterprise.js"

export interface IEnterpriseRepository {
    create(enterpriseToCreate: Enterprise): Promise<Enterprise>;
    findByName(name: string): Promise<Enterprise | null>;
    findById(id: number): Promise<Enterprise | null>;
    findAll(): Promise<Enterprise[]>;
    updateLogo(id: number, logoUrl: string): Promise<void>;
    getEnterpriseIdsByUserId(userId: number): Promise<number[]>;
}