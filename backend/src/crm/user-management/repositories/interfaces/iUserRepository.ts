import { User } from "../../domain/user.js";

export interface IUserRepository {
  create(userToCreate: User): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
  findAll(): Promise<User[]>;
}
