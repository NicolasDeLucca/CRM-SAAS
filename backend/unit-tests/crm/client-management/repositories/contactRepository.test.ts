import { describe, it, expect, beforeEach } from '@jest/globals';
import { ContactRepository } from '../../../../src/crm/client-management/repositories/implementation/contactRepository.js';
import { Contact } from '../../../../src/crm/client-management/domain/contact.js';
import { prisma } from '../../../helpers/setup.js';

describe('ContactRepository', () => {
  let contactRepository: ContactRepository;
  let testAccountId: number;

  beforeEach(async () => {
    contactRepository = new ContactRepository();
    
    const enterprise = await prisma.enterprise.create({
      data: {
        name: `Test Enterprise ${Date.now()}-${Math.random()}`,
        address: 'Test Address',
        website: 'https://test.com',
        logo: 'logo.png',
      },
    });

    const account = await prisma.account.create({
      data: {
        name: `Test Account ${Date.now()}`,
        enterpriseId: enterprise.id,
      },
    });
    testAccountId = account.id;
  });

  it('should create a new contact', async () => {
    const contactData = new Contact(
      null,
      testAccountId,
      'John Doe',
      'member',
      'john@test.com',
      '123-456-7890',
      '123 Main St'
    );

    const contact = await contactRepository.create(contactData);

    expect(contact.id).toBeDefined();
    expect(contact.name).toBe('John Doe');
    expect(contact.email).toBe('john@test.com');
  });

  it('should find contact by id', async () => {
    const contactData = new Contact(
      null,
      testAccountId,
      'Jane Doe',
      'member',
      'jane@test.com',
      '123-456-7890',
      '456 Oak Ave'
    );

    const createdContact = await contactRepository.create(contactData);
    const foundContact = await contactRepository.findById(createdContact.id!);

    expect(foundContact).toBeDefined();
    expect(foundContact?.name).toBe('Jane Doe');
  });

  it('should update a contact', async () => {
    const contactData = new Contact(
      null,
      testAccountId,
      'Bob Smith',
      'member',
      'bob@test.com',
      '123-456-7890',
      '789 Elm St'
    );

    const createdContact = await contactRepository.create(contactData);
    
    const updateData = new Contact(
      createdContact.id,
      testAccountId,
      'Robert Smith',
      'enterprise_admin',
      'robert@test.com',
      '098-765-4321',
      '321 Pine Ave'
    );

    const updatedContact = await contactRepository.update(updateData);

    expect(updatedContact.name).toBe('Robert Smith');
    expect(updatedContact.role).toBe('enterprise_admin');
  });

  it('should find contacts by account', async () => {
    const contact1 = new Contact(
      null,
      testAccountId,
      'Alice Johnson',
      'member',
      'alice@test.com',
      '111-222-3333',
      '111 First St'
    );

    const contact2 = new Contact(
      null,
      testAccountId,
      'Charlie Brown',
      'member',
      'charlie@test.com',
      '444-555-6666',
      '222 Second St'
    );

    await contactRepository.create(contact1);
    await contactRepository.create(contact2);

    const contacts = await contactRepository.findByAccount(testAccountId);

    expect(contacts.length).toBeGreaterThanOrEqual(2);
    expect(contacts.some(c => c.name === 'Alice Johnson')).toBe(true);
    expect(contacts.some(c => c.name === 'Charlie Brown')).toBe(true);
  });

  it('should throw error when creating contact with invalid account', async () => {
    const invalidContactData = new Contact(
      null,
      99999,
      'Invalid Contact',
      'member',
      'test@invalid.com',
      '123456789'
    );

    await expect(contactRepository.create(invalidContactData)).rejects.toThrow("Contact's account does not exist");
  });

  it('should throw error when updating to invalid account', async () => {
    const contactData = new Contact(null, testAccountId, 'Test', 'member', 'test@test.com');
    const contact = await contactRepository.create(contactData);
    contact.accountId = 99999;

    await expect(contactRepository.update(contact)).rejects.toThrow("Contact's account does not exist");
  });

  it('should throw error when updating non-existent contact', async () => {
    const nonExistentContact = new Contact(
      99999,
      testAccountId,
      'Test Contact',
      'member',
      'test@example.com',
      '123456789'
    );

    await expect(contactRepository.update(nonExistentContact)).rejects.toThrow();
  });

  it('should allow updating contact with same account', async () => {
    const contactData = new Contact(null, testAccountId, 'Original Name', 'member', 'test@test.com');
    const contact = await contactRepository.create(contactData);
    contact.name = 'Updated Name';

    const updatedContact = await contactRepository.update(contact);

    expect(updatedContact.name).toBe('Updated Name');
    expect(updatedContact.accountId).toBe(testAccountId);
  });

  it('should throw error when finding by invalid account', async () => {
    await expect(contactRepository.findByAccount(99999)).rejects.toThrow("Contact's account does not exist");
  });

  it('should delete all contacts for an account', async () => {
    const contact1 = new Contact(
      null,
      testAccountId,
      'Contact 1',
      'member',
      'contact1@test.com',
      '111-111-1111',
      '111 First St'
    );

    const contact2 = new Contact(
      null,
      testAccountId,
      'Contact 2',
      'member',
      'contact2@test.com',
      '222-222-2222',
      '222 Second St'
    );

    await contactRepository.create(contact1);
    await contactRepository.create(contact2);

    await contactRepository.deleteByAccount(testAccountId);

    const contacts = await contactRepository.findByAccount(testAccountId);
    expect(contacts.length).toBe(0);
  });
});
