import { Contact } from "../../domain/contact.js";

export interface IContactRepository {
  create(contactToCreate: Contact): Promise<Contact>;
  update(contactToUpdate: Contact): Promise<Contact>;
  findById(id: number): Promise<Contact | null>;
  findByAccount(accountId: number): Promise<Contact[]>;
  deleteByAccount(accountId: number): Promise<void>;
}
