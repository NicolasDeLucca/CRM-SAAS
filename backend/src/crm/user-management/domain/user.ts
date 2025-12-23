import { Role } from "@prisma/client";

export class User {
  constructor(
    public id: number | null,
    public email: string,
    public password: string,
    public roles: Role[],
    public enterpriseId: number | null = null
  ) {}
}
