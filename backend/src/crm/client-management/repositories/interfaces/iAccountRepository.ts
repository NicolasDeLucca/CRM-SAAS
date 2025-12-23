import { Account } from "../../domain/account.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export interface IAccountRepository {
  create(accountToCreate: Account): Promise<Account>;
  update(accountToUpdate: Account): Promise<Account>;
  findById(id: number): Promise<Account | null>;
  findByName(name: string, enterpriseId: number): Promise<Account | null>;
  findAll(): Promise<Account[]>;
  findByEnterprise(enterpriseId: number): Promise<Account[]>;
  findAllPaginated(params: PaginationParams): Promise<PaginatedResult<Account>>;
  findByEnterprisePaginated(enterpriseId: number, params: PaginationParams): Promise<PaginatedResult<Account>>;
  findAllTop(): Promise<Account[]>;
  findTopByEnterprise(enterpriseId: number): Promise<Account[]>;
}
