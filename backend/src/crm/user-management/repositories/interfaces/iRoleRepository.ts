import { Role } from "../../domain/role.js";

export interface IRoleRepository {
  createRole(role: Role): Promise<Role>;
  findRoleById(id: number): Promise<Role | null>;
  findRoleByName(name: string): Promise<Role | null>;
  findAllActiveRoles(): Promise<Role[]>;
  updateRole(role: Role): Promise<Role>;
  deactivateRole(id: number): Promise<void>;
}