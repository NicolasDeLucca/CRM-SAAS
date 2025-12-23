import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import type { Mocked } from 'jest-mock';
import { AccountService } from '../../../../src/crm/client-management/services/implementation/accountService.js';
import { IAccountRepository } from '../../../../src/crm/client-management/repositories/interfaces/iAccountRepository.js';
import { IContactRepository } from '../../../../src/crm/client-management/repositories/interfaces/iContactRepository.js';
import { IEnterpriseRepository } from '../../../../src/crm/client-management/repositories/interfaces/iEnterpriseRepository.js';
import { AccountCreateInDto } from '../../../../src/crm/client-management/models/account-models.js';
import { AccountUpdateDto } from '../../../../src/crm/client-management/models/account-models.js';
import { Account } from '../../../../src/crm/client-management/domain/account.js';
import { Contact } from '../../../../src/crm/client-management/domain/contact.js';
import { Enterprise } from '../../../../src/crm/client-management/domain/enterprise.js';
import { ResourceNotFoundException, InvalidRequestDataException } from '../../../../src/core/audit/exceptions/exception.js';

const mockAccountRepo: Mocked<IAccountRepository> = {
  create: jest.fn<any>(),
  findById: jest.fn<any>(),
  findAll: jest.fn<any>(),
  update: jest.fn<any>(),
  findByName: jest.fn<any>(),
  findAllTop: jest.fn<any>(),
  delete: jest.fn<any>(),
  findByEnterprise: jest.fn<any>(),
  findAllPaginated: jest.fn<any>(),
  findByEnterprisePaginated: jest.fn<any>(),
  findTopByEnterprise: jest.fn<any>(),
} as any;

const mockContactRepo: Mocked<IContactRepository> = {
  create: jest.fn<any>(),
  findById: jest.fn<any>(),
  update: jest.fn<any>(),
  findByAccount: jest.fn<any>(),
  deleteByAccount: jest.fn<any>(),
} as any;

const mockEnterpriseRepo: Mocked<IEnterpriseRepository> = {
  create: jest.fn<any>(),
  findById: jest.fn<any>(),
  findAll: jest.fn<any>(),
  update: jest.fn<any>(),
  findByName: jest.fn<any>(),
} as any;

describe('AccountService', () => {
  let accountService: AccountService;

  beforeEach(() => {
    jest.clearAllMocks();
    accountService = new AccountService(mockAccountRepo, mockContactRepo, mockEnterpriseRepo);
  });

  describe('createAccount', () => {
    it('should create a new account successfully', async () => {
      const inputDto = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const enterprise = new Enterprise(1, 'Test Enterprise', '123 Ent St', 'https://ent.com', 'logo.png');
      const account = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');

      mockAccountRepo.findByName.mockResolvedValue(null);
      mockEnterpriseRepo.findById.mockResolvedValue(enterprise);
      mockAccountRepo.create.mockResolvedValue(account);

      const result = await accountService.createAccount(inputDto);

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Account');
      expect(mockAccountRepo.create).toHaveBeenCalled();
    });

    it('should throw InvalidRequestDataException when account name already exists', async () => {
      const inputDto = new AccountCreateInDto('Duplicate Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const existingAccount = new Account(1, 'Duplicate Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');

      mockAccountRepo.findByName.mockResolvedValue(existingAccount);

      await expect(accountService.createAccount(inputDto)).rejects.toThrow(InvalidRequestDataException);
    });

    it('should throw ResourceNotFoundException when enterprise does not exist', async () => {
      const inputDto = new AccountCreateInDto('Test Account', 999, 'Technology', '123 Test St', 50, 'https://test.com');

      mockAccountRepo.findByName.mockResolvedValue(null);
      mockEnterpriseRepo.findById.mockResolvedValue(null);

      await expect(accountService.createAccount(inputDto)).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('getAccountById', () => {
    it('should retrieve account by id successfully', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(account);

      const result = await accountService.getAccountById(1);

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Account');
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.getAccountById(999)).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('updateAccount', () => {
    it('should update account successfully', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      const updatedAccount = new Account(1, 'Old Name', 1, 'New Industry', 'New Address', 100, 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const result = await accountService.updateAccount(1, updateDto);

      expect(result).toBeDefined();
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should update account with new name successfully when name is unique', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      updateDto.name = 'New Unique Name';
      const updatedAccount = new Account(1, 'New Unique Name', 1, 'New Industry', 'New Address', 100, 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(null); // Name is unique
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const result = await accountService.updateAccount(1, updateDto);

      expect(result).toBeDefined();
      expect(mockAccountRepo.findByName).toHaveBeenCalledWith('New Unique Name', 1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should throw InvalidRequestDataException when updating to duplicate name', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const duplicateAccount = new Account(2, 'Duplicate Name', 1, 'Finance', '456 Test Ave', 100, 'https://duplicate.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      updateDto.name = 'Duplicate Name';

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(duplicateAccount); // Name already exists

      await expect(accountService.updateAccount(1, updateDto)).rejects.toThrow(InvalidRequestDataException);
      await expect(accountService.updateAccount(1, updateDto)).rejects.toThrow('Account with same name already exists in the company.');
    });

    it('should throw ResourceNotFoundException when account to update does not exist', async () => {
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.updateAccount(999, updateDto)).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('deleteAccount', () => {
    it('should delete account successfully', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.deleteByAccount.mockResolvedValue(undefined);
      mockAccountRepo.update.mockResolvedValue({ ...account, isDeleted: true });

      await accountService.deleteAccount(1);

      expect(mockAccountRepo.findById).toHaveBeenCalledWith(1);
      expect(mockContactRepo.deleteByAccount).toHaveBeenCalledWith(1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when account to delete does not exist', async () => {
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.deleteAccount(999)).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('getAccounts', () => {
    it('should retrieve all accounts successfully', async () => {
      const accounts = [
        new Account(1, 'Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com'),
        new Account(2, 'Account 2', 1, 'Finance', '456 Test Ave', 100, 'https://test2.com'),
      ];
      mockAccountRepo.findAll.mockResolvedValue(accounts);

      const result = await accountService.getAccounts();

      expect(result).toBeDefined();
      expect(result.length).toBe(2);
    });

    it('should throw error when fetching accounts fails', async () => {
      mockAccountRepo.findAll.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccounts()).rejects.toThrow('Database error');
    });
  });

  describe('getTopAccounts', () => {
    it('should retrieve top accounts successfully', async () => {
      const topAccounts = [
        new Account(1, 'Top Account 1', 1),
        new Account(2, 'Top Account 2', 1),
      ];
      mockAccountRepo.findAllTop.mockResolvedValue(topAccounts);

      const result = await accountService.getTopAccounts();

      expect(mockAccountRepo.findAllTop).toHaveBeenCalled();
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Top Account 1');
    });

    it('should throw error when fetching top accounts fails', async () => {
      mockAccountRepo.findAllTop.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getTopAccounts()).rejects.toThrow('Database error');
    });
  });

  describe('deleteAccount - additional tests', () => {
    it('should delete contacts when deleting account', async () => {
      const testAccount = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(testAccount);
      mockContactRepo.deleteByAccount.mockResolvedValue(undefined);
      mockAccountRepo.update.mockResolvedValue({ ...testAccount, isDeleted: true });

      await accountService.deleteAccount(1);

      expect(mockContactRepo.deleteByAccount).toHaveBeenCalledWith(1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should throw error if contact deletion fails', async () => {
      const testAccount = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(testAccount);
      mockContactRepo.deleteByAccount.mockRejectedValue(new Error('Database error'));

      await expect(accountService.deleteAccount(1)).rejects.toThrow('Database error');
    });
  });

  describe('updateAccount - error handling', () => {
    it('should throw error when update fails', async () => {
      const testAccount = new Account(1, 'Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(testAccount);
      mockAccountRepo.update.mockRejectedValue(new Error('Database error'));

      const updateDto = new AccountUpdateDto('Test Account');

      await expect(accountService.updateAccount(1, updateDto)).rejects.toThrow('Database error');
    });
  });

  describe('getAccountById - additional tests', () => {
    it('should handle repository errors', async () => {
      mockAccountRepo.findById.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccountById(1)).rejects.toThrow('Database error');
    });
  });

  describe('createAccount - additional validation', () => {
    it('should validate enterprise exists before creating account', async () => {
      const inputDto = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      
      mockAccountRepo.findByName.mockResolvedValue(null);
      mockEnterpriseRepo.findById.mockResolvedValue(null);

      await expect(accountService.createAccount(inputDto)).rejects.toThrow(ResourceNotFoundException);
      expect(mockEnterpriseRepo.findById).toHaveBeenCalledWith(1);
    });
  });

  describe('getAccountsByEnterprise', () => {
    it('should return accounts filtered by enterprise', async () => {
      const accounts = [
        new Account(1, 'Account 1', 1, 'Technology', 'Address 1', 50, 'https://account1.com'),
        new Account(2, 'Account 2', 1, 'Finance', 'Address 2', 100, 'https://account2.com'),
      ];

      mockAccountRepo.findByEnterprise.mockResolvedValue(accounts);

      const result = await accountService.getAccountsByEnterprise(1);

      expect(result).toHaveLength(2);
      expect(mockAccountRepo.findByEnterprise).toHaveBeenCalledWith(1);
    });

    it('should handle errors when fetching accounts by enterprise', async () => {
      mockAccountRepo.findByEnterprise.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccountsByEnterprise(1)).rejects.toThrow('Database error');
    });
  });

  describe('getAccountsPaginated', () => {
    it('should return paginated accounts', async () => {
      const paginatedResult = {
        content: [
          new Account(1, 'Account 1', 1, 'Technology', 'Address 1', 50, 'https://account1.com'),
          new Account(2, 'Account 2', 1, 'Finance', 'Address 2', 100, 'https://account2.com'),
        ],
        totalElements: 20,
        totalPages: 2,
        currentPage: 1,
        pageSize: 10,
        hasNext: true,
        hasPrevious: false,
      };

      mockAccountRepo.findAllPaginated.mockResolvedValue(paginatedResult);

      const result = await accountService.getAccountsPaginated({ page: 1, size: 10 });

      expect(result.content).toHaveLength(2);
      expect(result.totalElements).toBe(20);
      expect(result.totalPages).toBe(2);
      expect(result.currentPage).toBe(1);
      expect(result.hasNext).toBe(true);
      expect(result.hasPrevious).toBe(false);
      expect(mockAccountRepo.findAllPaginated).toHaveBeenCalledWith({ page: 1, size: 10 });
    });

    it('should handle errors when fetching paginated accounts', async () => {
      mockAccountRepo.findAllPaginated.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccountsPaginated({ page: 1, size: 10 })).rejects.toThrow('Database error');
    });
  });

  describe('getAccountsByEnterprisePaginated', () => {
    it('should return paginated accounts filtered by enterprise', async () => {
      const paginatedResult = {
        content: [
          new Account(1, 'Account 1', 1, 'Technology', 'Address 1', 50, 'https://account1.com'),
          new Account(2, 'Account 2', 1, 'Finance', 'Address 2', 100, 'https://account2.com'),
        ],
        totalElements: 15,
        totalPages: 2,
        currentPage: 1,
        pageSize: 10,
        hasNext: true,
        hasPrevious: false,
      };

      mockAccountRepo.findByEnterprisePaginated.mockResolvedValue(paginatedResult);

      const result = await accountService.getAccountsByEnterprisePaginated(1, { page: 1, size: 10 });

      expect(result.content).toHaveLength(2);
      expect(result.totalElements).toBe(15);
      expect(mockAccountRepo.findByEnterprisePaginated).toHaveBeenCalledWith(1, { page: 1, size: 10 });
    });

    it('should handle errors when fetching paginated enterprise accounts', async () => {
      mockAccountRepo.findByEnterprisePaginated.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccountsByEnterprisePaginated(1, { page: 1, size: 10 })).rejects.toThrow('Database error');
    });
  });

  describe('getTopAccounts', () => {
    it('should return top accounts', async () => {
      const topAccounts = [
        new Account(1, 'Top Account 1', 1, 'Technology', 'Address 1', 100, 'https://top1.com'),
        new Account(2, 'Top Account 2', 1, 'Finance', 'Address 2', 150, 'https://top2.com'),
        new Account(3, 'Top Account 3', 1, 'Healthcare', 'Address 3', 200, 'https://top3.com'),
      ];

      mockAccountRepo.findAllTop.mockResolvedValue(topAccounts);

      const result = await accountService.getTopAccounts();

      expect(result).toHaveLength(3);
      expect(mockAccountRepo.findAllTop).toHaveBeenCalled();
    });

    it('should handle errors when fetching top accounts', async () => {
      mockAccountRepo.findAllTop.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getTopAccounts()).rejects.toThrow('Database error');
    });
  });

  describe('getTopAccountsByEnterprise', () => {
    it('should return top accounts for a specific enterprise', async () => {
      const topAccounts = [
        new Account(1, 'E1 Top Account 1', 1, 'Technology', 'Address 1', 100, 'https://e1top1.com'),
        new Account(2, 'E1 Top Account 2', 1, 'Finance', 'Address 2', 150, 'https://e1top2.com'),
      ];

      mockAccountRepo.findTopByEnterprise.mockResolvedValue(topAccounts);

      const result = await accountService.getTopAccountsByEnterprise(1);

      expect(result).toHaveLength(2);
      expect(mockAccountRepo.findTopByEnterprise).toHaveBeenCalledWith(1);
    });

    it('should handle errors when fetching top accounts by enterprise', async () => {
      mockAccountRepo.findTopByEnterprise.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getTopAccountsByEnterprise(1)).rejects.toThrow('Database error');
    });
  });

  describe('getAccountByIdAndEnterprise', () => {
    it('should return account when it belongs to the specified enterprise', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);

      const result = await accountService.getAccountByIdAndEnterprise(1, 1);

      expect(result.name).toBe('Test Account');
      expect(mockAccountRepo.findById).toHaveBeenCalledWith(1);
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.getAccountByIdAndEnterprise(999, 1)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ResourceNotFoundException when account belongs to different enterprise', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);

      await expect(accountService.getAccountByIdAndEnterprise(1, 2)).rejects.toThrow(ResourceNotFoundException);
      await expect(accountService.getAccountByIdAndEnterprise(1, 2)).rejects.toThrow('Account not found or access denied');
    });

    it('should handle errors when fetching account by ID and enterprise', async () => {
      mockAccountRepo.findById.mockRejectedValue(new Error('Database error'));

      await expect(accountService.getAccountByIdAndEnterprise(1, 1)).rejects.toThrow('Database error');
    });
  });

  describe('updateAccountByEnterprise', () => {
    it('should update account when it belongs to the specified enterprise', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', 'Old Address', 50, 'https://old.com');
      const updatedAccount = new Account(1, 'Old Name', 1, 'New Industry', 'New Address', 100, 'https://new.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const result = await accountService.updateAccountByEnterprise(1, 1, updateDto);

      expect(result.industry).toBe('New Industry');
      expect(mockAccountRepo.findById).toHaveBeenCalledWith(1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should update account with new name when name is unique', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', 'Old Address', 50, 'https://old.com');
      const updatedAccount = new Account(1, 'New Unique Name', 1, 'New Industry', 'New Address', 100, 'https://new.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      updateDto.name = 'New Unique Name';

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(null); // Name is unique
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const result = await accountService.updateAccountByEnterprise(1, 1, updateDto);

      expect(result).toBeDefined();
      expect(mockAccountRepo.findByName).toHaveBeenCalledWith('New Unique Name', 1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should throw InvalidRequestDataException when updating to duplicate name', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', 'Old Address', 50, 'https://old.com');
      const duplicateAccount = new Account(2, 'Duplicate Name', 1, 'Finance', '456 Test Ave', 100, 'https://duplicate.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', 100, 'https://new.com');
      updateDto.name = 'Duplicate Name';

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(duplicateAccount); // Name already exists

      await expect(accountService.updateAccountByEnterprise(1, 1, updateDto)).rejects.toThrow(InvalidRequestDataException);
      await expect(accountService.updateAccountByEnterprise(1, 1, updateDto)).rejects.toThrow('Account with same name already exists in the company.');
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', '100', 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.updateAccountByEnterprise(999, 1, updateDto)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ResourceNotFoundException when account belongs to different enterprise', async () => {
      const existingAccount = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');
      const updateDto = new AccountUpdateDto('New Industry', 'New Address', '100', 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(existingAccount);

      await expect(accountService.updateAccountByEnterprise(1, 2, updateDto)).rejects.toThrow(ResourceNotFoundException);
      await expect(accountService.updateAccountByEnterprise(1, 2, updateDto)).rejects.toThrow('Account not found or access denied');
    });

    it('should handle errors when updating account by enterprise', async () => {
      const existingAccount = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');
      
      const updateDto = new AccountUpdateDto('Test Account', 'New Industry', 'New Address', 100, 'https://new.com');

      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.update.mockRejectedValue(new Error('Database error'));

      await expect(accountService.updateAccountByEnterprise(1, 1, updateDto)).rejects.toThrow('Database error');
    });
  });

  describe('deleteAccountByEnterprise', () => {
    it('should delete account when it belongs to the specified enterprise', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.deleteByAccount.mockResolvedValue(undefined);
      mockAccountRepo.update.mockResolvedValue(account);

      await accountService.deleteAccountByEnterprise(1, 1);

      expect(mockAccountRepo.findById).toHaveBeenCalledWith(1);
      expect(mockContactRepo.deleteByAccount).toHaveBeenCalledWith(1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(accountService.deleteAccountByEnterprise(999, 1)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ResourceNotFoundException when account belongs to different enterprise', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);

      await expect(accountService.deleteAccountByEnterprise(1, 2)).rejects.toThrow(ResourceNotFoundException);
      await expect(accountService.deleteAccountByEnterprise(1, 2)).rejects.toThrow('Account not found or access denied');
    });

    it('should handle errors when deleting contacts', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.deleteByAccount.mockRejectedValue(new Error('Database error'));

      await expect(accountService.deleteAccountByEnterprise(1, 1)).rejects.toThrow('Database error');
    });

    it('should handle errors when updating account as deleted', async () => {
      const account = new Account(1, 'Test Account', 1, 'Technology', 'Address', 50, 'https://test.com');

      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.deleteByAccount.mockResolvedValue(undefined);
      mockAccountRepo.update.mockRejectedValue(new Error('Database error'));

      await expect(accountService.deleteAccountByEnterprise(1, 1)).rejects.toThrow('Database error');
    });
  });

  describe('updateAccount - name validation logic', () => {
    it('should skip name uniqueness validation when name does not change', async () => {
      const existingAccount = new Account(1, 'Same Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.update.mockResolvedValue(existingAccount);

      const updateDto = new AccountUpdateDto('Same Name', 'New Industry', 'New Address', 100, 'https://new.com');

      await accountService.updateAccount(1, updateDto);

      expect(mockAccountRepo.findByName).not.toHaveBeenCalled();
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should call name uniqueness validation when name changes', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const updatedAccount = new Account(1, 'New Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      
      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(null);
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const updateDto = new AccountUpdateDto('New Name', 'Technology', '123 Test St', 50, 'https://test.com');

      await accountService.updateAccount(1, updateDto);

      expect(mockAccountRepo.findByName).toHaveBeenCalledWith('New Name', 1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });
  });

  describe('updateAccountByEnterprise - name validation logic', () => {
    it('should skip name uniqueness validation when name does not change', async () => {
      const existingAccount = new Account(1, 'Same Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.update.mockResolvedValue(existingAccount);

      const updateDto = new AccountUpdateDto('Same Name', 'New Industry', 'New Address', 100, 'https://new.com');

      await accountService.updateAccountByEnterprise(1, 1, updateDto);

      expect(mockAccountRepo.findByName).not.toHaveBeenCalled();
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });

    it('should call name uniqueness validation when name changes', async () => {
      const existingAccount = new Account(1, 'Old Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const updatedAccount = new Account(1, 'New Name', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      
      mockAccountRepo.findById.mockResolvedValue(existingAccount);
      mockAccountRepo.findByName.mockResolvedValue(null);
      mockAccountRepo.update.mockResolvedValue(updatedAccount);

      const updateDto = new AccountUpdateDto('New Name', 'Technology', '123 Test St', 50, 'https://test.com');

      await accountService.updateAccountByEnterprise(1, 1, updateDto);

      expect(mockAccountRepo.findByName).toHaveBeenCalledWith('New Name', 1);
      expect(mockAccountRepo.update).toHaveBeenCalled();
    });
  });
});

