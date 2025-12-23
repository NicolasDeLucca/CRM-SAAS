import { UserCreateInDto, UserCreateOutDto, UserRetrievalDto } from "../../models/user-models.js";

export interface IUserService {
  createUser(userToCreate: UserCreateInDto): Promise<UserCreateOutDto>;
  getUserById(id: number): Promise<UserRetrievalDto>;
  getUserByEmail(email: string): Promise<UserRetrievalDto | null>;
  getAllUsers(): Promise<UserRetrievalDto[]>;
}