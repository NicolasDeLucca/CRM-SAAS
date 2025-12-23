import { Request } from "express";
import { ContactUpdateDto, ContactCreateInDto, ContactCreateOutDto, ContactDto } from "../../models/contact-models.js";

export interface IContactService {
  createContact(contactData: any, req: Request): Promise<ContactCreateOutDto>;
  getContactsByAccount(accountId: number, req: Request): Promise<ContactDto[]>;
  getContactById(id: number, req: Request): Promise<ContactCreateInDto>;
  updateContact(id: number, contactData: any, req: Request): Promise<ContactUpdateDto>;
  deleteContact(id: number, req: Request): Promise<void>;
}
