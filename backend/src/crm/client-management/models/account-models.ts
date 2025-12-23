import { Account } from "../domain/account.js";

export class AccountCreateInDto {
  constructor(
    public name: string,
    public enterpriseId: number,
    public industry?: string,
    public address?: string,
    public employees?: number,
    public website?: string
  ) {}

  static toDto(account: Account | any): AccountCreateInDto {
    return new AccountCreateInDto(
      account.name,
      account.enterpriseId,
      account.industry,
      account.address,
      account.employees,
      account.website
    );
  }

  public toEntity(id : number | null = null): Account {
    return new Account(
      id,
      this.name,
      this.enterpriseId,
      this.industry,
      this.address,
      this.employees,
      this.website,
      false
    );
  }
}

export class AccountCreateOutDto {
  constructor(
    public id: number | null,
    public name: string
  ) {}

  public static toDto(account: Account): AccountCreateOutDto {
    return new AccountCreateOutDto(
      account.id, 
      account.name
    );
  }
}

export class AccountUpdateDto {
  constructor(
    public name?: string,
    public industry?: string,
    public address?: string,
    public employees?: number,
    public website?: string,
    public isDeleted?: boolean
  ) {}

  static toDto(account: Account | any): AccountUpdateDto {
    return new AccountUpdateDto(
      account.name,
      account.industry,
      account.address,
      account.employees,
      account.website,
      account.isDeleted
    );
  }

  public toEntity(id: number, name: string, enterpriseId: number): Account {
    return new Account(
      id,
      name,
      enterpriseId,
      this.industry,
      this.address,
      this.employees,
      this.website,
      false
    );
  }
}

// Para listas, usar directamente Account[] en lugar de DTOs específicos
export class AccountDto {
  constructor(
    public id: number | null,
    public name: string,
    public enterpriseId: number,
    public industry?: string,
    public address?: string,
    public employees?: number,
    public website?: string
  ) {}

  public static toDto(account: Account): AccountDto {
    return new AccountDto(
      account.id,
      account.name,
      account.enterpriseId,
      account.industry,
      account.address,
      account.employees,
      account.website
    );
  }
}