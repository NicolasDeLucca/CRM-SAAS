import { Contact } from "../domain/contact.js";

export class ContactCreateInDto {
  constructor (
    public accountId: number,    
    public name?: string,
    public role?: string,
    public email?: string,
    public phone?: string,
    public address?: string,
  ) {}

  static toDto(contact: Contact | any): ContactCreateInDto {
    return new ContactCreateInDto(
      contact.accountId,
      contact.name,
      contact.role,
      contact.email,
      contact.phone,
      contact.address
    );
  }

  public toEntity(id? : number): Contact {
    return new Contact(
      id ?? null,
      this.accountId,
      this.name,
      this.role,
      this.email,
      this.phone,
      this.address
    );
  }
}

export class ContactCreateOutDto {
  constructor(
    public id: number | null,
    public accountId: number,
    public email?: string
  ) {}

  public static toDto(contact: Contact): ContactCreateOutDto {
    return new ContactCreateOutDto(
        contact.id,
        contact.accountId,
        contact.email
    );
  }
}

export class ContactUpdateDto {
    constructor(
      public name?: string,
      public email?: string,
      public role?: string,
      public accountId?: number,
      public phone?: string,
      public address?: string,
      public isDeleted?: boolean
    ) {}

    static toDto(contact: Contact | any): ContactUpdateDto {
      return new ContactUpdateDto(
        contact.name,
        contact.email,
        contact.role,
        contact.accountId,
        contact.phone,
        contact.address,
        contact.isDeleted
      );
    }

    public toEntity(id: number, accountId: number): Contact {
      return new Contact(
        id,
        accountId,
        this.name,
        this.role,
        this.email,
        this.phone,
        this.address,
        this.isDeleted
      );
    }
}

// Para listas, usar directamente Contact[] en lugar de DTOs específicos
export class ContactDto {
  constructor(
    public id: number | null,
    public accountId: number,
    public name?: string,
    public role?: string,
    public email?: string,
    public phone?: string,
    public address?: string,
    public isDeleted?: boolean
  ) {}

  static toDto(contact: Contact | any): ContactDto {
    return new ContactDto(
      contact.id,
      contact.accountId,
      contact.name,
      contact.role,
      contact.email,
      contact.phone,
      contact.address,
      contact.isDeleted
    );
  }
}