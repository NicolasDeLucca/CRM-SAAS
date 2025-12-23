import { Request } from "express";
import { IContactService } from "../interfaces/iContactService.js";
import { ContactCreateInDto, ContactCreateOutDto, ContactUpdateDto, ContactDto } from "../../models/contact-models.js";
import { IContactRepository } from "../../repositories/interfaces/iContactRepository.js";
import { IAccountRepository } from "../../repositories/interfaces/iAccountRepository.js";
import { AuthorizationHelper } from "../../../user-management/auth/authorizationHelper.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { InvalidRequestDataException, ResourceNotFoundException, ForbiddenException } from "../../../../core/audit/exceptions/exception.js";

export class ContactService extends LoggerService implements IContactService {
  constructor(
    private contactRepo: IContactRepository,
    private accountRepo: IAccountRepository
  ) {
    super("ContactService");
  }

  async createContact(contactData: any, req: Request): Promise<ContactCreateOutDto> {
    this.logInfo("Creating contact", { contactData });
    try {
      const account = await this.accountRepo.findById(contactData.accountId);
      if (!account) {
        throw new ResourceNotFoundException("Account not found");
      }

      if (!AuthorizationHelper.canAccessResource(req, account.enterpriseId)) {
        throw new ForbiddenException("Access denied to this account's enterprise");
      }
      const contactDto = new ContactCreateInDto(
        contactData.accountId,
        contactData.name,
        contactData.role,
        contactData.email,
        contactData.phone,
        contactData.address
      );
      const contactEntity = contactDto.toEntity();
      const createdContact = await this.contactRepo.create(contactEntity);

      this.logInfo("Contact created successfully", { id: createdContact.id });
      return ContactCreateOutDto.toDto(createdContact);
    } catch (error) {
      this.logError("Error creating contact", { error });
      throw error;
    }
  }

  async getContactById(id: number, req: Request): Promise<ContactCreateInDto> {
    this.logInfo("Fetching contact by ID", { id });
    try {
      const contact = await this.contactRepo.findById(id);
      if (!contact) {
        throw new ResourceNotFoundException("Contact not found");
      }
      const account = await this.accountRepo.findById(contact.accountId);
      if (!account) {
        throw new ResourceNotFoundException("Related account not found");
      }

      if (!AuthorizationHelper.canAccessResource(req, account.enterpriseId)) {
        throw new ForbiddenException("Access denied to this contact");
      }

      this.logInfo("Contact fetched successfully", { id });
      return ContactCreateInDto.toDto(contact);
    } catch (error) {
      this.logError("Error fetching contact by ID", { error, id });
      throw error;
    }
  }

  async getContactsByAccount(accountId: number, req: Request): Promise<ContactDto[]> {
    this.logInfo("Fetching contacts by account", { accountId });
    try {
      const account = await this.accountRepo.findById(accountId);
      if (!account) {
        throw new ResourceNotFoundException("Account not found");
      }

      if (!AuthorizationHelper.canAccessResource(req, account.enterpriseId)) {
        throw new ForbiddenException("Access denied to this account");
      }

      const contacts = await this.contactRepo.findByAccount(accountId);
      const contactDtos = contacts.map(contact => ContactDto.toDto(contact));

      this.logInfo("Contacts fetched successfully", { accountId, count: contactDtos.length });
      return contactDtos;
    } catch (error) {
      this.logError("Error fetching contacts by account", { error, accountId });
      throw error;
    }
  }

  async updateContact(id: number, contactData: any, req: Request): Promise<ContactUpdateDto> {
    this.logInfo("Updating contact", { id, contactData });
    const contactToBeUpdated = await this.getContactById(id, req);
    try {
      const updateDto = new ContactUpdateDto(
        contactData.name || contactToBeUpdated.name,
        contactData.email || contactToBeUpdated.email,
        contactData.role || contactToBeUpdated.role,
        contactData.accountId || contactToBeUpdated.accountId,
        contactData.phone || contactToBeUpdated.phone,
        contactData.address || contactToBeUpdated.address,
        contactData.isDeleted
      );

      const contactEntity = updateDto.toEntity(id, contactToBeUpdated.accountId);
      const updatedContact = await this.contactRepo.update(contactEntity);

      this.logInfo("Contact updated successfully", { id: updatedContact.id });
      return ContactUpdateDto.toDto(updatedContact);
    } catch (error) {
      this.logError("Error updating contact", { error, id });
      throw error;
    }
  }

  async deleteContact(id: number, req: Request): Promise<void> {
    this.logInfo("Deleting contact", { id });
    const contactToDelete = await this.getContactById(id, req);
    try {
      const contactEntityToBeDeleted = contactToDelete.toEntity(id);
      contactEntityToBeDeleted.isDeleted = true;
      await this.contactRepo.update(contactEntityToBeDeleted);

      this.logInfo("Contact deleted successfully", { id });
    } catch (error) {
      this.logError("Error deleting contact", { error, id });
      throw error;
    }
  }
}