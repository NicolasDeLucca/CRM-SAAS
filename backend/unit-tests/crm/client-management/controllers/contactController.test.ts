import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import type { Mocked } from 'jest-mock';
import { Request, Response } from 'express';
import { ContactController } from '../../../../src/crm/client-management/controllers/contactController.js';
import { IContactService } from '../../../../src/crm/client-management/services/interfaces/iContactService.js';
import { ContactCreateInDto, ContactCreateOutDto } from '../../../../src/crm/client-management/models/contact-models.js';
import { ContactUpdateDto } from '../../../../src/crm/client-management/models/contact-models.js';
import { ResourceNotFoundException } from '../../../../src/core/audit/exceptions/exception.js';

const mockContactService: Mocked<IContactService> = {
    createContact: jest.fn<any>(),
    getContactById: jest.fn<any>(),
    getContactsByAccount: jest.fn<any>(),
    updateContact: jest.fn<any>(),
    deleteContact: jest.fn<any>(),
} as any;

describe('ContactController', () => {
    let contactController: ContactController;
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;

    beforeEach(() => {
        jest.clearAllMocks();
        contactController = new ContactController(mockContactService);
        
        mockRequest = {
            body: {},
            params: {},
        };
        
        mockResponse = {
            status: jest.fn<any>().mockReturnThis(),
            json: jest.fn<any>().mockReturnThis(),
        };
    });

    describe('create', () => {
        it('should create contact and return 201', async () => {
            const contactData = new ContactCreateInDto('John Doe', 'member', 'john@test.com', 1, '123-456-7890', '123 Main St');
            const createdContact = new ContactCreateOutDto(1, 'john@test.com', 1);
            
            mockRequest.body = contactData;
            mockContactService.createContact.mockResolvedValue(createdContact);

            await contactController.create(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.status).toHaveBeenCalledWith(201);
            expect(mockResponse.json).toHaveBeenCalledWith(createdContact);
        });
    });

    describe('getById', () => {
        it('should retrieve contact by id', async () => {
            const contact = new ContactCreateInDto('Jane Doe', 'member', 'jane@test.com', 1, '123-456-7890', '456 Oak Ave');
            mockRequest.params = { id: '1' };
            mockContactService.getContactById.mockResolvedValue(contact);

            await contactController.getById(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith(contact);
        });
    });

  describe('delete', () => {
    it('should delete contact successfully', async () => {
      mockRequest.params = { id: '1' };
      mockContactService.deleteContact.mockResolvedValue();
      mockResponse.send = jest.fn().mockReturnValue(mockResponse);

      await contactController.delete(mockRequest as Request, mockResponse as Response);

      expect(mockContactService.deleteContact).toHaveBeenCalledWith(1, mockRequest);
      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();
    });
  });    describe('listByAccount', () => {
        it('should retrieve all contacts for an account', async () => {
            const contacts = [
                new ContactCreateInDto('Alice Johnson', 'member', 'alice@test.com', 1, '111-222-3333', '111 First St'),
                new ContactCreateInDto('Charlie Brown', 'member', 'charlie@test.com', 1, '444-555-6666', '222 Second St'),
            ];
            mockRequest.params = { accountId: '1' };
            mockContactService.getContactsByAccount.mockResolvedValue(contacts);

            await contactController.listByAccount(mockRequest as Request, mockResponse as Response);

            expect(mockResponse.json).toHaveBeenCalledWith(contacts);
        });
    });

    describe('update', () => {
        it('should update contact successfully', async () => {
            const updateData = new ContactUpdateDto('Robert Smith', 1);
            const updatedContact = new ContactUpdateDto('Robert Smith', 1);
            
            mockRequest.params = { id: '1' };
            mockRequest.body = updateData;
            mockContactService.updateContact.mockResolvedValue(updatedContact);

            await contactController.update(mockRequest as Request, mockResponse as Response);

            expect(mockContactService.updateContact).toHaveBeenCalledWith(1, updateData, mockRequest);
            expect(mockResponse.json).toHaveBeenCalledWith(updatedContact);
        });
    });
});
