import { Contact } from "../../domain/contact.js";
import { IContactRepository } from "../interfaces/iContactRepository.js";
import prisma from "../../../../core/orm/prisma/prisma.js";
import { InvalidRequestDataException } from "../../../../core/audit/exceptions/exception.js";

export class ContactRepository implements IContactRepository {
    
    async create(contact: Contact): Promise<Contact> {
        await this.validateContactAccount(contact.accountId);
        const { id, ...createData } = contact;
        const createdContact = await prisma.contact.create({
            data: createData
        });
        return createdContact as Contact;
    }

    async update(contact: Contact): Promise<Contact> {
        const existingContact = await this.findById(contact.id as number) as Contact;
        if (contact.accountId && contact.accountId !== existingContact.accountId) {
            await this.validateContactAccount(contact.accountId);
        }
        const { id, ...updateData } = contact;
        const updatedContact = await prisma.contact.update({
            where: { id: id! },
            data: updateData,
        });
        return updatedContact as Contact;
    }

    async deleteByAccount(accountId: number): Promise<void> {
        await prisma.contact.updateMany({
            where: { 
                accountId, 
                isDeleted: false 
            },
            data: { isDeleted: true }
        })
    }

    async findById(id: number): Promise<Contact | null> {
        const retrievedContact = await prisma.contact.findFirst({
            where: { id, isDeleted: false },
        });
        return retrievedContact as Contact | null;
    }

    async findByAccount(accountId: number): Promise<Contact[]> {
        await this.validateContactAccount(accountId);
        const contacts = await prisma.contact.findMany({
            where: { 
                accountId,
                isDeleted: false 
            },
            orderBy: { name: 'asc' }
        });
        return contacts as Contact[];
    }
    
    async validateContactAccount(accountId: number): Promise<void> {
        const relatedAccount = await prisma.account.findUnique({
            where: { id: accountId, isDeleted: false }
        });
        if (!relatedAccount) {
            throw new InvalidRequestDataException("Contact's account does not exist.");
        }
    }
}