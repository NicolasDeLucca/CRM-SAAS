import prisma from "../../../../core/orm/prisma/prisma.js";
import { Role } from "../../domain/role.js";
import { IRoleRepository } from "../interfaces/iRoleRepository.js";

export class RoleRepository implements IRoleRepository {
  async createRole(role: Role): Promise<Role> {
    const { id, ...createData } = role;
    const created = await prisma.role.create({
      data: createData
    });
    return this.mapToRoleEntity(created);
  }

  async findRoleById(id: number): Promise<Role | null> {
    const role = await prisma.role.findUnique({
      where: { id }
    });
    return role ? this.mapToRoleEntity(role) : null;
  }

  async findRoleByName(name: string): Promise<Role | null> {
    const role = await prisma.role.findUnique({
      where: { name }
    });
    return role ? this.mapToRoleEntity(role) : null;
  }

  async findAllActiveRoles(): Promise<Role[]> {
    const roles = await prisma.role.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });
    return roles.map(this.mapToRoleEntity);
  }

  async updateRole(role: Role): Promise<Role> {
    const { id, ...updateData } = role;
    const updated = await prisma.role.update({
      where: { id: id! },
      data: updateData
    });
    return this.mapToRoleEntity(updated);
  }

  async deactivateRole(id: number): Promise<void> {
    await prisma.role.update({
      where: { id },
      data: { isActive: false }
    });
  }

  private mapToRoleEntity(data: any): Role {
    return new Role(
      data.id,
      data.name,
      data.description,
      data.isActive
    );
  }
}