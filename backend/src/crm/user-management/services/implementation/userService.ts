import { UserCreateInDto, UserCreateOutDto, UserRetrievalDto } from "../../models/user-models.js";
import { IUserRepository } from "../../repositories/interfaces/iUserRepository.js";
import { IUserService } from "../interfaces/iUserService.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { InvalidRequestDataException, ResourceNotFoundException } from "../../../../core/audit/exceptions/exception.js";
import { IEnterpriseService } from "../../../client-management/services/interfaces/iEnterpriseService.js";
import bcrypt from 'bcrypt';

export class UserService extends LoggerService implements IUserService {
  constructor(private userRepo: IUserRepository, private enterpriseService: IEnterpriseService) {
    super("UserService");
  }

  async createUser(userToCreate: UserCreateInDto): Promise<UserCreateOutDto> {
    this.logInfo("Creating user", { userToCreate });
    try {
      const retrievedUser = await this.userRepo.findByEmail(userToCreate.email);
      if (retrievedUser) {
        throw new InvalidRequestDataException("User with same email already exists.");
      }
      if (!userToCreate.roles.some(role => role.name === 'saas_admin')) {
        if (!userToCreate.enterpriseId) {
          throw new InvalidRequestDataException("User must belong to an Enterprise.");
        }
        const retrievedEnterprise = await this.enterpriseService.getEnterpriseById(userToCreate.enterpriseId);
        if (!retrievedEnterprise) {
          throw new InvalidRequestDataException("User's Enterprise not found.");
        }
      }

      userToCreate.password = await bcrypt.hash(userToCreate.password, 12);

      const userEntity = userToCreate.toEntity();
      const createdUser = await this.userRepo.create(userEntity);
      this.logInfo("User created successfully", { id: createdUser.id });
      return UserCreateOutDto.toDto(createdUser);
    } 
    catch (error) {
      this.logError("Error creating user", { error });
      throw error;
    }
  }

  async getUserById(id: number): Promise<UserRetrievalDto> {
    this.logInfo("Fetching user by ID", { id });
    try {
      const retrievedUser = await this.userRepo.findById(id);
      if (!retrievedUser)
        throw new ResourceNotFoundException("User not found");
      this.logInfo("User successfully fetched", { id: retrievedUser.id });  
      return UserRetrievalDto.toDto(retrievedUser);
    } 
    catch (error) {
      this.logError("Error fetching user by ID", { error, id });
      throw error;
    }
  }
  
  async getUserByEmail(email: string): Promise<UserRetrievalDto | null> {
    this.logInfo("Fetching user by email", { email });
    try {
      const retrievedUser = await this.userRepo.findByEmail(email);
      if (!retrievedUser)
        throw new ResourceNotFoundException("User not found");
      this.logInfo("User successfully fetched", { id: retrievedUser.id });  
      return UserRetrievalDto.toDto(retrievedUser);
    } 
    catch (error) {
      this.logError("Error fetching user by email", { error, email });
      throw error;
    }
  }

  async getAllUsers(): Promise<UserRetrievalDto[]> {
    this.logInfo("Fetching all users");
    try {
      const users = await this.userRepo.findAll();
      this.logInfo("Users successfully fetched", { count: users.length });  
      return users.map(user => UserRetrievalDto.toDto(user));
    } 
    catch (error) {
      this.logError("Error fetching all users", { error });
      throw error;
    }
  }

}