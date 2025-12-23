export class Invitation {
  constructor(
    public id: number | null,
    public email: string,
    public token: string,
    public role: string, // Cambiado a un único rol
    public enterpriseId: number,
    public invitedById: number,
    public isUsed: boolean = false,
    public expiresAt: Date,
    public createdAt?: Date,
    public updatedAt?: Date
  ) {}
}