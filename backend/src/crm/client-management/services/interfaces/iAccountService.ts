import { AccountUpdateDto, AccountCreateInDto, AccountCreateOutDto, AccountDto } from "../../models/account-models.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export interface IAccountService {
  createAccount(accountToCreate: AccountCreateInDto): Promise<AccountCreateOutDto>;
  getAccounts(): Promise<AccountDto[]>;
  getAccountsByEnterprise(enterpriseId: number): Promise<AccountDto[]>;
  getAccountsPaginated(params: PaginationParams): Promise<PaginatedResult<AccountDto>>;
  getAccountsByEnterprisePaginated(enterpriseId: number, params: PaginationParams): Promise<PaginatedResult<AccountDto>>;
  getAccountById(id: number): Promise<AccountCreateInDto>;
  getAccountByIdAndEnterprise(id: number, enterpriseId: number): Promise<AccountCreateInDto>;
  getTopAccounts(): Promise<AccountCreateInDto[]>;
  getTopAccountsByEnterprise(enterpriseId: number): Promise<AccountCreateInDto[]>;
  updateAccount(id: number, accountToUpdate: AccountUpdateDto): Promise<AccountUpdateDto>;
  updateAccountByEnterprise(id: number, enterpriseId: number, accountToUpdate: AccountUpdateDto): Promise<AccountUpdateDto>;
  deleteAccount(id: number): Promise<void>;
  deleteAccountByEnterprise(id: number, enterpriseId: number): Promise<void>;
}
