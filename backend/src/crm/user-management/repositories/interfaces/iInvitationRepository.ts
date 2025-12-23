import { Invitation } from "../../domain/invitation.js";

export interface IInvitationRepository {
  create(invitation: Invitation): Promise<Invitation>;
  findByToken(token: string): Promise<Invitation | null>;
  findByEmail(email: string): Promise<Invitation | null>;
  markAsUsed(id: number): Promise<void>;
  findActiveByEnterpriseId(enterpriseId: number): Promise<Invitation[]>;
  deleteExpired(): Promise<number>;
}