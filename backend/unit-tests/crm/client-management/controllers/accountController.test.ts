import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import type { Mocked } from 'jest-mock';
import { Request, Response } from 'express';
import { AccountController } from '../../../../src/crm/client-management/controllers/accountController.js';
import { IAccountService } from '../../../../src/crm/client-management/services/interfaces/iAccountService.js';
import { AccountCreateInDto, AccountCreateOutDto } from '../../../../src/crm/client-management/models/account-models.js';
import { AccountUpdateDto } from '../../../../src/crm/client-management/models/account-models.js';
import { ResourceNotFoundException, InvalidRequestDataException } from '../../../../src/core/audit/exceptions/exception.js';

const mockAccountService: Mocked<IAccountService> = {
  createAccount: jest.fn<any>(),
  getAccountById: jest.fn<any>(),
  getAccounts: jest.fn<any>(),
  updateAccount: jest.fn<any>(),
  deleteAccount: jest.fn<any>(),
  getTopAccounts: jest.fn<any>(),
  getAccountsByEnterprise: jest.fn<any>(),
  getAccountsPaginated: jest.fn<any>(),
  getAccountsByEnterprisePaginated: jest.fn<any>(),
  getAccountByIdAndEnterprise: jest.fn<any>(),
  updateAccountByEnterprise: jest.fn<any>(),
  deleteAccountByEnterprise: jest.fn<any>(),
  getTopAccountsByEnterprise: jest.fn<any>(),
} as any;

describe('AccountController', () => {
  let accountController: AccountController;
  let mockRequest: Partial<Request> & { isEnterpriseScoped?: boolean; enterpriseId?: number };
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    accountController = new AccountController(mockAccountService);
    
    mockRequest = {
      body: {},
      params: {},
    };
    
    mockResponse = {
      status: jest.fn<any>().mockReturnThis(),
      json: jest.fn<any>().mockReturnThis(),
      send: jest.fn<any>().mockReturnThis(),
    };
  });

  describe('create', () => {
    it('should create account and return 201', async () => {
      const accountData = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      const createdAccount = new AccountCreateOutDto(1, 'Test Account');
      
      mockRequest.body = accountData;
      mockAccountService.createAccount.mockResolvedValue(createdAccount);

      await accountController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(createdAccount);
    });
  });

  describe('getById', () => {
    it('should retrieve account by id', async () => {
      const account = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      mockRequest.params = { id: '1' };
      mockAccountService.getAccountById.mockResolvedValue(account);

      await accountController.getById(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.json).toHaveBeenCalledWith(account);
    });
  });

  describe('delete', () => {
    it('should delete account successfully', async () => {
      mockRequest.params = { id: '1' };
      mockRequest.isEnterpriseScoped = false;
      mockAccountService.deleteAccount.mockResolvedValue();

      await accountController.delete(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.deleteAccount).toHaveBeenCalledWith(1);
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });
  });

  describe('listTopAccounts', () => {
    it('should retrieve top accounts successfully', async () => {
      const topAccounts = [
        new AccountCreateInDto('Top Account 1', 1),
        new AccountCreateInDto('Top Account 2', 1),
      ];
      mockAccountService.getTopAccounts.mockResolvedValue(topAccounts as any);

      await accountController.listTopAccounts(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getTopAccounts).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith(topAccounts);
    });
  });

  describe('list', () => {
    it('should retrieve all accounts', async () => {
      const accounts = [
        new AccountCreateInDto('Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com'),
        new AccountCreateInDto('Account 2', 1, 'Finance', '456 Test Ave', 100, 'https://test2.com'),
      ];
      mockAccountService.getAccounts.mockResolvedValue(accounts);

      await accountController.list(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.json).toHaveBeenCalledWith(accounts);
    });
  });

  describe('update', () => {
    it('should update account successfully', async () => {
      const updateData = new AccountUpdateDto('Technology', '123 Test St', 50, 'https://test.com');
      const updatedAccount = new AccountUpdateDto('Technology', '123 Test St', 50, 'https://test.com');
      
      mockRequest.params = { id: '1' };
      mockRequest.body = updateData;
      mockAccountService.updateAccount.mockResolvedValue(updatedAccount);

      await accountController.update(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.updateAccount).toHaveBeenCalledWith(1, updateData);
      expect(mockResponse.json).toHaveBeenCalledWith(updatedAccount);
    });
  });

  describe('list - enterprise scoped', () => {
    it('should list accounts by enterprise when isEnterpriseScoped is true', async () => {
      const accounts = [
        new AccountCreateInDto('Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com'),
      ];
      
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.getAccountsByEnterprise.mockResolvedValue(accounts as any);

      await accountController.list(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountsByEnterprise).toHaveBeenCalledWith(1);
      expect(mockResponse.json).toHaveBeenCalledWith(accounts);
    });

    it('should list all accounts when isEnterpriseScoped is false', async () => {
      const accounts = [
        new AccountCreateInDto('Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com'),
      ];
      
      mockRequest.isEnterpriseScoped = false;
      mockAccountService.getAccounts.mockResolvedValue(accounts as any);

      await accountController.list(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccounts).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith(accounts);
    });
  });

  describe('listPaginated', () => {
    it('should list paginated accounts', async () => {
      const paginatedResult = {
        content: [new AccountCreateInDto('Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com')],
        totalElements: 1,
        totalPages: 1,
        currentPage: 1,
        pageSize: 10,
        hasNext: false,
        hasPrevious: false,
      };
      
      mockRequest.query = { page: '1', size: '10' };
      mockAccountService.getAccountsPaginated.mockResolvedValue(paginatedResult as any);

      await accountController.listPaginated(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountsPaginated).toHaveBeenCalledWith({ page: 1, size: 10 });
      expect(mockResponse.json).toHaveBeenCalledWith(paginatedResult);
    });

    it('should use default pagination values when not provided', async () => {
      const paginatedResult = {
        content: [],
        totalElements: 0,
        totalPages: 0,
        currentPage: 1,
        pageSize: 10,
        hasNext: false,
        hasPrevious: false,
      };
      
      mockRequest.query = {};
      mockAccountService.getAccountsPaginated.mockResolvedValue(paginatedResult as any);

      await accountController.listPaginated(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountsPaginated).toHaveBeenCalledWith({ page: 1, size: 10 });
    });

    it('should list paginated accounts by enterprise when isEnterpriseScoped is true', async () => {
      const paginatedResult = {
        content: [new AccountCreateInDto('Account 1', 1, 'Technology', '123 Test St', 50, 'https://test1.com')],
        totalElements: 1,
        totalPages: 1,
        currentPage: 1,
        pageSize: 10,
        hasNext: false,
        hasPrevious: false,
      };
      
      mockRequest.query = { page: '2', size: '5' };
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.getAccountsByEnterprisePaginated.mockResolvedValue(paginatedResult as any);

      await accountController.listPaginated(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountsByEnterprisePaginated).toHaveBeenCalledWith(1, { page: 2, size: 5 });
      expect(mockResponse.json).toHaveBeenCalledWith(paginatedResult);
    });
  });

  describe('getById - enterprise scoped', () => {
    it('should get account by ID and enterprise when isEnterpriseScoped is true', async () => {
      const account = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      
      mockRequest.params = { id: '1' };
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.getAccountByIdAndEnterprise.mockResolvedValue(account);

      await accountController.getById(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountByIdAndEnterprise).toHaveBeenCalledWith(1, 1);
      expect(mockResponse.json).toHaveBeenCalledWith(account);
    });

    it('should get account by ID when isEnterpriseScoped is false', async () => {
      const account = new AccountCreateInDto('Test Account', 1, 'Technology', '123 Test St', 50, 'https://test.com');
      
      mockRequest.params = { id: '1' };
      mockRequest.isEnterpriseScoped = false;
      mockAccountService.getAccountById.mockResolvedValue(account);

      await accountController.getById(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getAccountById).toHaveBeenCalledWith(1);
      expect(mockResponse.json).toHaveBeenCalledWith(account);
    });
  });

  describe('listTopAccounts', () => {
    it('should list top accounts', async () => {
      const topAccounts = [
        new AccountCreateInDto('Top Account 1', 1, 'Technology', '123 Test St', 100, 'https://top1.com'),
        new AccountCreateInDto('Top Account 2', 1, 'Finance', '456 Test Ave', 150, 'https://top2.com'),
      ];
      
      mockAccountService.getTopAccounts.mockResolvedValue(topAccounts);

      await accountController.listTopAccounts(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getTopAccounts).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith(topAccounts);
    });

    it('should list top accounts by enterprise when isEnterpriseScoped is true', async () => {
      const topAccounts = [
        new AccountCreateInDto('E1 Top Account', 1, 'Technology', '123 Test St', 100, 'https://e1top.com'),
      ];
      
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.getTopAccountsByEnterprise.mockResolvedValue(topAccounts);

      await accountController.listTopAccounts(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.getTopAccountsByEnterprise).toHaveBeenCalledWith(1);
      expect(mockResponse.json).toHaveBeenCalledWith(topAccounts);
    });
  });

  describe('update - enterprise scoped', () => {
    it('should update account by enterprise when isEnterpriseScoped is true', async () => {
      const updateData = new AccountUpdateDto('Technology', '123 Test St', 50, 'https://test.com');
      const updatedAccount = new AccountUpdateDto('Technology', '123 Test St', 50, 'https://test.com');
      
      mockRequest.params = { id: '1' };
      mockRequest.body = updateData;
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.updateAccountByEnterprise.mockResolvedValue(updatedAccount);

      await accountController.update(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.updateAccountByEnterprise).toHaveBeenCalledWith(1, 1, updateData);
      expect(mockResponse.json).toHaveBeenCalledWith(updatedAccount);
    });
  });

  describe('delete', () => {
    it('should delete account successfully', async () => {
      mockRequest.params = { id: '1' };
      mockAccountService.deleteAccount.mockResolvedValue(undefined);

      await accountController.delete(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.deleteAccount).toHaveBeenCalledWith(1);
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });

    it('should delete account by enterprise when isEnterpriseScoped is true', async () => {
      mockRequest.params = { id: '1' };
      mockRequest.isEnterpriseScoped = true;
      mockRequest.enterpriseId = 1;
      mockAccountService.deleteAccountByEnterprise.mockResolvedValue(undefined);

      await accountController.delete(mockRequest as Request, mockResponse as Response);

      expect(mockAccountService.deleteAccountByEnterprise).toHaveBeenCalledWith(1, 1);
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });
  });
});
