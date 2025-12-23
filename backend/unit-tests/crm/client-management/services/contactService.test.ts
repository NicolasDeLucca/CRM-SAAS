import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import type { Mocked } from 'jest-mock';
import { Request } from 'express';
import { ContactService } from '../../../../src/crm/client-management/services/implementation/contactService.js';
import { IContactRepository } from '../../../../src/crm/client-management/repositories/interfaces/iContactRepository.js';
import { IAccountRepository } from '../../../../src/crm/client-management/repositories/interfaces/iAccountRepository.js';
import { ContactCreateInDto } from '../../../../src/crm/client-management/models/contact-models.js';
import { ContactUpdateDto } from '../../../../src/crm/client-management/models/contact-models.js';
import { Contact } from '../../../../src/crm/client-management/domain/contact.js';
import { Account } from '../../../../src/crm/client-management/domain/account.js';
import { ResourceNotFoundException, ForbiddenException } from '../../../../src/core/audit/exceptions/exception.js';
import { AuthorizationHelper } from '../../../../src/crm/user-management/auth/authorizationHelper.js';

const mockContactRepo: Mocked<IContactRepository> = {
  create: jest.fn<any>(),
  findById: jest.fn<any>(),
  update: jest.fn<any>(),
  findByAccount: jest.fn<any>(),
  deleteByAccount: jest.fn<any>(),
} as any;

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

const mockRequest: Partial<Request> = {
  user: {
    role: 'saas_admin',
    enterpriseId: 1,
    id: 1,
    email: 'test@example.com'
  }
} as any;

describe('ContactService', () => {
  let contactService: ContactService;

  beforeEach(() => {
    jest.clearAllMocks();
    contactService = new ContactService(mockContactRepo, mockAccountRepo);
    jest.spyOn(AuthorizationHelper, 'canAccessResource').mockReturnValue(true);
  });

  describe('createContact', () => {
    it('should create a new contact successfully', async () => {
      const inputDto = new ContactCreateInDto(1, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      const contact = new Contact(1, 1, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      const account = new Account(1, 'Test Account', 1);

      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.create.mockResolvedValue(contact);

      const result = await contactService.createContact(inputDto, mockRequest as Request);

      expect(result).toBeDefined();
      expect(result.email).toBe('john@test.com');
      expect(mockContactRepo.create).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      const inputDto = new ContactCreateInDto(999, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(contactService.createContact(inputDto, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ForbiddenException when user cannot access account enterprise', async () => {
      const inputDto = new ContactCreateInDto(1, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      const account = new Account(1, 'Test Account', 999);
      
      mockAccountRepo.findById.mockResolvedValue(account);
      (AuthorizationHelper.canAccessResource as jest.Mock).mockReturnValueOnce(false);

      await expect(contactService.createContact(inputDto, mockRequest as Request)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getContactById', () => {
    it('should retrieve contact by id successfully', async () => {
      const contact = new Contact(1, 1, 'Jane Doe', 'member', 'jane@test.com', '123-456-7890', '456 Oak Ave');
      const account = new Account(1, 'Test Account', 1);
      
      mockContactRepo.findById.mockResolvedValue(contact);
      mockAccountRepo.findById.mockResolvedValue(account);

      const result = await contactService.getContactById(1, mockRequest as Request);

      expect(result).toBeDefined();
      expect(result.name).toBe('Jane Doe');
    });

    it('should throw ResourceNotFoundException when contact not found', async () => {
      mockContactRepo.findById.mockResolvedValue(null);

      await expect(contactService.getContactById(999, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ResourceNotFoundException when related account not found', async () => {
      const contact = new Contact(1, 1, 'Jane Doe', 'member', 'jane@test.com', '123-456-7890', '456 Oak Ave');
      
      mockContactRepo.findById.mockResolvedValue(contact);
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(contactService.getContactById(1, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ForbiddenException when user cannot access contact', async () => {
      const contact = new Contact(1, 1, 'Jane Doe', 'member', 'jane@test.com', '123-456-7890', '456 Oak Ave');
      const account = new Account(1, 'Test Account', 999);
      
      mockContactRepo.findById.mockResolvedValue(contact);
      mockAccountRepo.findById.mockResolvedValue(account);
      (AuthorizationHelper.canAccessResource as jest.Mock).mockReturnValueOnce(false);

      await expect(contactService.getContactById(1, mockRequest as Request)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateContact', () => {
    it('should update contact successfully', async () => {
      const existingContact = new Contact(1, 1, 'Bob Smith', 'member', 'bob@test.com', '123-456-7890', '789 Elm St');
      const updateDto = new ContactUpdateDto('Robert Smith', 'robert@test.com', 'enterprise_admin', 1, '098-765-4321', '321 Pine Ave');
      const updatedContact = new Contact(1, 1, 'Robert Smith', 'enterprise_admin', 'robert@test.com', '098-765-4321', '321 Pine Ave');
      const account = new Account(1, 'Test Account', 1);

      mockContactRepo.findById.mockResolvedValue(existingContact);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.update.mockResolvedValue(updatedContact);

      const result = await contactService.updateContact(1, updateDto, mockRequest as Request);

      expect(result).toBeDefined();
      expect(mockContactRepo.update).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when contact to update does not exist', async () => {
      const updateDto = new ContactUpdateDto('Test', 'test@test.com');
      mockContactRepo.findById.mockResolvedValue(null);

      await expect(contactService.updateContact(999, updateDto, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });
  });

  describe('deleteContact', () => {
    it('should delete contact successfully', async () => {
      const contact = new Contact(1, 1, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      const account = new Account(1, 'Test Account', 1);
      
      mockContactRepo.findById.mockResolvedValue(contact);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.update.mockResolvedValue({ ...contact, isDeleted: true });

      await contactService.deleteContact(1, mockRequest as Request);

      expect(mockContactRepo.findById).toHaveBeenCalledWith(1);
      expect(mockContactRepo.update).toHaveBeenCalled();
    });

    it('should throw ResourceNotFoundException when contact to delete does not exist', async () => {
      mockContactRepo.findById.mockResolvedValue(null);

      await expect(contactService.deleteContact(999, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw error when delete fails', async () => {
      const contact = new Contact(1, 1, 'John Doe', 'member', 'john@test.com', '123-456-7890', '123 Main St');
      const account = new Account(1, 'Test Account', 1);
      
      mockContactRepo.findById.mockResolvedValue(contact);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.update.mockRejectedValue(new Error('Database error'));

      await expect(contactService.deleteContact(1, mockRequest as Request)).rejects.toThrow('Database error');
    });
  });

  describe('getContactsByAccount', () => {
    it('should retrieve all contacts for an account successfully', async () => {
      const contacts = [
        new Contact(1, 1, 'Alice Johnson', 'member', 'alice@test.com', '111-222-3333', '111 First St'),
        new Contact(2, 1, 'Charlie Brown', 'member', 'charlie@test.com', '444-555-6666', '222 Second St'),
      ];
      const account = new Account(1, 'Test Account', 1);
      
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.findByAccount.mockResolvedValue(contacts);

      const result = await contactService.getContactsByAccount(1, mockRequest as Request);

      expect(result).toBeDefined();
      expect(result.length).toBe(2);
    });

    it('should throw error when fetching contacts fails', async () => {
      const account = new Account(1, 'Test Account', 1);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.findByAccount.mockRejectedValue(new Error('Database error'));

      await expect(contactService.getContactsByAccount(1, mockRequest as Request)).rejects.toThrow('Database error');
    });

    it('should throw ResourceNotFoundException when account not found', async () => {
      mockAccountRepo.findById.mockResolvedValue(null);

      await expect(contactService.getContactsByAccount(999, mockRequest as Request)).rejects.toThrow(ResourceNotFoundException);
    });

    it('should throw ForbiddenException when user cannot access account', async () => {
      const account = new Account(1, 'Test Account', 999);
      
      mockAccountRepo.findById.mockResolvedValue(account);
      (AuthorizationHelper.canAccessResource as jest.Mock).mockReturnValueOnce(false);

      await expect(contactService.getContactsByAccount(1, mockRequest as Request)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('createContact - error handling', () => {
    it('should throw error when creation fails', async () => {
      const account = new Account(1, 'Test Account', 1);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.create.mockRejectedValue(new Error('Database error'));

      const createDto = new ContactCreateInDto(1, 'Test Contact', 'admin', 'test@example.com', '123456789');

      await expect(contactService.createContact(createDto, mockRequest as Request)).rejects.toThrow('Database error');
    });
  });

  describe('updateContact - error handling', () => {
    it('should throw error when update fails', async () => {
      const testContact = new Contact(1, 1, 'Test Contact', 'member', 'test@test.com');
      const account = new Account(1, 'Test Account', 1);
      
      mockContactRepo.findById.mockResolvedValue(testContact);
      mockAccountRepo.findById.mockResolvedValue(account);
      mockContactRepo.update.mockRejectedValue(new Error('Database error'));

      const updateDto = new ContactUpdateDto('Updated Name', 'updated@test.com', undefined, 1, '999-999-9999');

      await expect(contactService.updateContact(1, updateDto, mockRequest as Request)).rejects.toThrow('Database error');
    });
  });

  describe('updateContact - field update logic', () => {
    it('should use provided values when all fields are present', async () => {
      const existingContact = new Contact(1, 1, 'Old Name', 'Old Role', 'old@test.com', '111-111-1111', 'Old Address');
      mockContactRepo.findById.mockResolvedValue(existingContact);
      
      const updatedContact = new Contact(1, 1, 'New Name', 'New Role', 'new@test.com', '222-222-2222', 'New Address');
      mockContactRepo.update.mockResolvedValue(updatedContact);

      const updateDto = {
        name: 'New Name',
        email: 'new@test.com',
        role: 'New Role',
        accountId: 1,
        phone: '222-222-2222',
        address: 'New Address'
      };

      const result = await contactService.updateContact(1, updateDto, mockRequest as Request);

      expect(result.name).toBe('New Name');
      expect(result.email).toBe('new@test.com');
      expect(result.role).toBe('New Role');
      expect(result.phone).toBe('222-222-2222');
      expect(result.address).toBe('New Address');
    });

    it('should use existing values when fields are not provided', async () => {
      const existingContact = new Contact(1, 1, 'Existing Name', 'Existing Role', 'existing@test.com', '111-111-1111', 'Existing Address');
      mockContactRepo.findById.mockResolvedValue(existingContact);
      
      const updatedContact = new Contact(1, 1, 'Existing Name', 'Existing Role', 'existing@test.com', '111-111-1111', 'Existing Address');
      mockContactRepo.update.mockResolvedValue(updatedContact);

      const updateDto = {};

      const result = await contactService.updateContact(1, updateDto, mockRequest as Request);

      expect(result.name).toBe('Existing Name');
      expect(result.email).toBe('existing@test.com');
      expect(result.role).toBe('Existing Role');
      expect(result.phone).toBe('111-111-1111');
      expect(result.address).toBe('Existing Address');
    });

    it('should mix provided and existing values', async () => {
      const existingContact = new Contact(1, 1, 'Old Name', 'Old Role', 'old@test.com', '111-111-1111', 'Old Address');
      mockContactRepo.findById.mockResolvedValue(existingContact);
      
      const updatedContact = new Contact(1, 1, 'New Name', 'Old Role', 'old@test.com', '222-222-2222', 'Old Address');
      mockContactRepo.update.mockResolvedValue(updatedContact);

      const updateDto = {
        name: 'New Name',
        phone: '222-222-2222'
      };

      const result = await contactService.updateContact(1, updateDto, mockRequest as Request);

      expect(result.name).toBe('New Name');
      expect(result.phone).toBe('222-222-2222');
      expect(result.email).toBe('old@test.com');
      expect(result.role).toBe('Old Role');
      expect(result.address).toBe('Old Address');
    });
  });
});

