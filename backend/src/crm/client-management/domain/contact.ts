export class Contact {
  constructor(
    public id: number | null,
    public accountId: number,
    public name?: string,
    public role?: string,
    public email?: string,
    public phone?: string,
    public address?: string,
    public isDeleted: boolean = false
  ) {}
}