export class Account {
  constructor(
    public id: number | null,
    public name: string,
    public enterpriseId: number,
    public industry?: string,
    public address?: string,
    public employees?: number,
    public website?: string,
    public isDeleted: boolean = false
  ) {}
}