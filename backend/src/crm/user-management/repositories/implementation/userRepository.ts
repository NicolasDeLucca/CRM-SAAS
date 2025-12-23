import { User } from "../../domain/user.js";
import { IUserRepository } from "../interfaces/iUserRepository.js";
import prisma from "../../../../core/orm/prisma/prisma.js";

export class UserRepository implements IUserRepository {

  async create(userToCreate: User): Promise<User> {
      const { id, roles, ...createData } = userToCreate;

      const createdUser = await prisma.user.create({
          data: createData
      });

      if (roles && roles.length > 0) {
          for (const role of roles) {
              const roleRecord = await prisma.role.findUnique({ where: { name: role.name } });
              if (roleRecord) {
                  await prisma.userRole.create({
                      data: {
                          userId: createdUser.id,
                          roleId: roleRecord.id
                      }
                  });
              }
          }
      }

      const userWithRoles = await prisma.user.findUnique({
          where: { id: createdUser.id },
          include: {
              userRoles: {
                  include: {
                      role: true
                  }
              }
          }
      });

      return {
          ...userWithRoles,
          roles: userWithRoles?.userRoles.map((userRole) => userRole.role) || []
      } as User;
  }

  async findByEmail(email: string): Promise<User | null> {
      const retrievedUser = await prisma.user.findFirst({
          where: { 
            email: email
          },
          include: {
            userRoles: {
              include: {
                role: true
              }
            }
          }
        });

      if (!retrievedUser) {
          return null;
      }

      return {
          ...retrievedUser,
          roles: retrievedUser.userRoles.map((userRole) => userRole.role) || []
      } as User;
  }

  async findById(id: number): Promise<User | null> {
      if (!id || isNaN(id) || !Number.isInteger(id) || id <= 0) {
        return null;
      }
      const retrievedUser = await prisma.user.findFirst({
          where: { id: id },
          include: {
            userRoles: {
              include: {
                role: true
              }
            }
          }
      });
      return {
          ...retrievedUser,
          roles: retrievedUser?.userRoles.map((userRole) => userRole.role) || []
      } as User;
  }

  async findAll(): Promise<User[]> {
      const users = await prisma.user.findMany({
          include: {
            userRoles: {
              include: {
                role: true
              }
            }
          }
      });

      return users.map(user => ({
          ...user,
          roles: user.userRoles.map((userRole) => userRole.role) || []
      })) as User[];
  }
  
}