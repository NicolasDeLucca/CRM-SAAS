export class ApiKey {
  constructor(
    public id: number | null,
    public name: string,
    public keyHash: string,
    public isActive: boolean,
    public userId: number,
    public createdAt?: Date,
    public updatedAt?: Date
  ) {}
}