import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { AccountUpdateDto, AccountCreateInDto, AccountCreateOutDto, AccountDto } from "../../models/account-models.js";
import { IAccountRepository } from "../../repositories/interfaces/iAccountRepository.js";
import { IAccountService } from "../interfaces/iAccountService.js";
import { ResourceNotFoundException, InvalidRequestDataException } from "../../../../core/audit/exceptions/exception.js";
import { IContactRepository } from "../../repositories/interfaces/iContactRepository.js";
import { IEnterpriseRepository } from "../../repositories/interfaces/iEnterpriseRepository.js";
import { eventBus } from "../../../../core/events/eventBus.js";
import { EventTypes } from "../../../../core/events/domainEvents.js";
import { PaginatedResult, PaginationParams } from "../../../../core/types/pagination.js";

export class AccountService extends LoggerService implements IAccountService {
  constructor(
    private accountRepo: IAccountRepository, 
    private contactRepo: IContactRepository, 
    private enterpriseRepo: IEnterpriseRepository
  ) {
    super("AccountService");
  }

  async createAccount(accountToCreate: AccountCreateInDto): Promise<AccountCreateOutDto> {
    this.logInfo("Creating account", { accountToCreate });
    try {
      const retrievedAccount = await this.accountRepo.findByName(accountToCreate.name, accountToCreate.enterpriseId);
      if (retrievedAccount) {
        throw new InvalidRequestDataException("Account with same name already exists in the company.");
      }
      const retrievedEnterprise = await this.enterpriseRepo.findById(accountToCreate.enterpriseId);
      if (!retrievedEnterprise) {
        throw new ResourceNotFoundException("Account's Enterprise not found");
      }
      const accountEntity = accountToCreate.toEntity();
      const createdAccount = await this.accountRepo.create(accountEntity);
      this.logInfo("Account created successfully", { id: createdAccount.id });
      return AccountCreateOutDto.toDto(createdAccount);
    } 
    catch (error) {
      this.logError("Error creating account", { error });
      throw error;
    }
  }

  async getAccounts(): Promise<AccountDto[]> {
    this.logInfo("Fetching all accounts");
    try {
      const retrievedAccounts = await this.accountRepo.findAll();
      this.logInfo(`Fetched ${retrievedAccounts.length} accounts`);
      return retrievedAccounts.map(acc => AccountDto.toDto(acc));
    }
    catch (error) {
      this.logError("Error fetching accounts", { error });
      throw error;
    }
  }

  async getAccountsByEnterprise(enterpriseId: number): Promise<AccountDto[]> {
    this.logInfo("Fetching accounts by enterprise", { enterpriseId });
    try {
      const retrievedAccounts = await this.accountRepo.findByEnterprise(enterpriseId);
      this.logInfo(`Fetched ${retrievedAccounts.length} accounts for enterprise ${enterpriseId}`);
      return retrievedAccounts.map(acc => AccountDto.toDto(acc));
    }
    catch (error) {
      this.logError("Error fetching accounts by enterprise", { error, enterpriseId });
      throw error;
    }
  }

  async getAccountsPaginated(params: PaginationParams): Promise<PaginatedResult<AccountDto>> {
    this.logInfo("Fetching accounts paginated", { params });
    try {
      const paginatedResult = await this.accountRepo.findAllPaginated(params);
      this.logInfo(`Fetched ${paginatedResult.content.length} accounts of ${paginatedResult.totalElements} total`);
      
      return {
        content: paginatedResult.content.map(acc => AccountDto.toDto(acc)),
        totalElements: paginatedResult.totalElements,
        totalPages: paginatedResult.totalPages,
        currentPage: paginatedResult.currentPage,
        pageSize: paginatedResult.pageSize,
        hasNext: paginatedResult.hasNext,
        hasPrevious: paginatedResult.hasPrevious
      };
    }
    catch (error) {
      this.logError("Error fetching accounts paginated", { error, params });
      throw error;
    }
  }

  async getAccountsByEnterprisePaginated(enterpriseId: number, params: PaginationParams): Promise<PaginatedResult<AccountDto>> {
    this.logInfo("Fetching accounts by enterprise paginated", { enterpriseId, params });
    try {
      const paginatedResult = await this.accountRepo.findByEnterprisePaginated(enterpriseId, params);
      this.logInfo(`Fetched ${paginatedResult.content.length} accounts of ${paginatedResult.totalElements} total for enterprise ${enterpriseId}`);
      
      return {
        content: paginatedResult.content.map(acc => AccountDto.toDto(acc)),
        totalElements: paginatedResult.totalElements,
        totalPages: paginatedResult.totalPages,
        currentPage: paginatedResult.currentPage,
        pageSize: paginatedResult.pageSize,
        hasNext: paginatedResult.hasNext,
        hasPrevious: paginatedResult.hasPrevious
      };
    }
    catch (error) {
      this.logError("Error fetching accounts by enterprise paginated", { error, enterpriseId, params });
      throw error;
    }
  }

  async getTopAccounts(): Promise<AccountCreateInDto[]> {
    this.logInfo("Fetching top accounts");
    try {
      const retrievedAccounts = await this.accountRepo.findAllTop();
      this.logInfo(`Fetched ${retrievedAccounts.length} top accounts`);
      return retrievedAccounts.map(acc => AccountCreateInDto.toDto(acc));
    }
    catch (error) {
      this.logError("Error fetching top accounts", { error });
      throw error;
    }
  }

  async getTopAccountsByEnterprise(enterpriseId: number): Promise<AccountCreateInDto[]> {
    this.logInfo("Fetching top accounts by enterprise", { enterpriseId });
    try {
      const retrievedAccounts = await this.accountRepo.findTopByEnterprise(enterpriseId);
      this.logInfo(`Fetched ${retrievedAccounts.length} top accounts for enterprise ${enterpriseId}`);
      return retrievedAccounts.map(acc => AccountCreateInDto.toDto(acc));
    }
    catch (error) {
      this.logError("Error fetching top accounts by enterprise", { error, enterpriseId });
      throw error;
    }
  }

  async getAccountById(id: number): Promise<AccountCreateInDto> {
    this.logInfo("Fetching account by ID", { id });
    try {
      const retrievedAccount = await this.accountRepo.findById(id);
      if (!retrievedAccount)
        throw new ResourceNotFoundException("Account not found");
      this.logInfo("Account successfully fetched", { id: retrievedAccount.id });  
      return AccountCreateInDto.toDto(retrievedAccount);
    } 
    catch (error) {
      this.logError("Error fetching account by ID", { error, id });
      throw error;
    }
  }

  async getAccountByIdAndEnterprise(id: number, enterpriseId: number): Promise<AccountCreateInDto> {
    this.logInfo("Fetching account by ID and enterprise", { id, enterpriseId });
    try {
      const retrievedAccount = await this.accountRepo.findById(id);
      if (!retrievedAccount)
        throw new ResourceNotFoundException("Account not found");
      
      if (retrievedAccount.enterpriseId !== enterpriseId) {
        throw new ResourceNotFoundException("Account not found or access denied");
      }
      
      this.logInfo("Account successfully fetched with enterprise validation", { id: retrievedAccount.id, enterpriseId });  
      return AccountCreateInDto.toDto(retrievedAccount);
    } 
    catch (error) {
      this.logError("Error fetching account by ID and enterprise", { error, id, enterpriseId });
      throw error;
    }
  }

  async updateAccount(id: number, accountToUpdate: AccountUpdateDto): Promise<AccountUpdateDto> {
    this.logInfo("Updating account", { id });
    const accountToBeUpdated = await this.getAccountById(id);
    try {
      const newName = accountToUpdate.name || accountToBeUpdated.name;
      
      // Validar que el nombre sea único si ha cambiado
      if (newName !== accountToBeUpdated.name) {
        const existingAccount = await this.accountRepo.findByName(newName, accountToBeUpdated.enterpriseId);
        if (existingAccount) {
          throw new InvalidRequestDataException("Account with same name already exists in the company.");
        }
      }
      
      const accountEntity = accountToUpdate.toEntity(id, newName, accountToBeUpdated.enterpriseId);
      const updatedAccount = await this.accountRepo.update(accountEntity);
      this.logInfo("Account updated successfully", { id: updatedAccount.id });
      return AccountUpdateDto.toDto(updatedAccount);
    }
    catch (error) {
      this.logError("Error updating account", { error, id: id });
      throw error;
    }
  }

  async deleteAccount(id: number): Promise<void> {
    this.logInfo("Deleting account contacts", { id });
    const accountToDelete = await this.getAccountById(id);
    try {
      await this.contactRepo.deleteByAccount(id);
      this.logInfo("Contacts deleted successfully", { accountId: id });
    }
    catch(error) {
      this.logError("Error deleting account contacts", { error, accountId: id });
      throw error;
    }
    this.logInfo("Deleting account", { id });
    const accountEntityToBeDeleted = accountToDelete.toEntity(id);
    accountEntityToBeDeleted.isDeleted = true;
    await this.accountRepo.update(accountEntityToBeDeleted);
    this.logInfo("Account deleted successfully", { id });
    eventBus.emit(EventTypes.ACCOUNT_DELETED, {
      accountId: id.toString(),
      deletedAt: new Date()
    });
    this.logInfo("Account deletion event emitted", { accountId: id });
  }

  async updateAccountByEnterprise(id: number, enterpriseId: number, accountToUpdate: AccountUpdateDto): Promise<AccountUpdateDto> {
    this.logInfo("Updating account with enterprise validation", { id, enterpriseId });
    const accountToBeUpdated = await this.getAccountByIdAndEnterprise(id, enterpriseId);
    try {
      const newName = accountToUpdate.name || accountToBeUpdated.name;
      
      // Validar que el nombre sea único si ha cambiado
      if (newName !== accountToBeUpdated.name) {
        const existingAccount = await this.accountRepo.findByName(newName, accountToBeUpdated.enterpriseId);
        if (existingAccount) {
          throw new InvalidRequestDataException("Account with same name already exists in the company.");
        }
      }
      
      const accountEntity = accountToUpdate.toEntity(id, newName, accountToBeUpdated.enterpriseId);
      const updatedAccount = await this.accountRepo.update(accountEntity);
      this.logInfo("Account updated successfully with enterprise validation", { id: updatedAccount.id, enterpriseId });
      return AccountUpdateDto.toDto(updatedAccount);
    }
    catch (error) {
      this.logError("Error updating account with enterprise validation", { error, id, enterpriseId });
      throw error;
    }
  }

  async deleteAccountByEnterprise(id: number, enterpriseId: number): Promise<void> {
    this.logInfo("Deleting account with enterprise validation", { id, enterpriseId });
    const accountToDelete = await this.getAccountByIdAndEnterprise(id, enterpriseId);
    try {
      await this.contactRepo.deleteByAccount(id);
      this.logInfo("Contacts deleted successfully", { accountId: id });
    }
    catch(error) {
      this.logError("Error deleting account contacts", { error, accountId: id });
      throw error;
    }
    this.logInfo("Deleting account", { id });
    const accountEntityToBeDeleted = accountToDelete.toEntity(id);
    accountEntityToBeDeleted.isDeleted = true;
    await this.accountRepo.update(accountEntityToBeDeleted);
    this.logInfo("Account deleted successfully with enterprise validation", { id, enterpriseId });
    eventBus.emit(EventTypes.ACCOUNT_DELETED, {
      accountId: id.toString(),
      deletedAt: new Date()
    });
    this.logInfo("Account deletion event emitted", { accountId: id });
  }
}
