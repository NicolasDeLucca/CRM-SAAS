import prisma from "../../../../core/orm/prisma/prisma.js";
import { Invitation } from "../../domain/invitation.js";
import { IInvitationRepository } from "../interfaces/iInvitationRepository.js";
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";

export class InvitationRepository extends LoggerService implements IInvitationRepository {
  constructor() {
    super("InvitationRepository");
  }

  async create(invitation: Invitation): Promise<Invitation> {
    const { id, role, ...createData } = invitation;

    this.logInfo("Creating invitation", { createData });

    const created = await prisma.invitation.create({
      data: {
        ...createData
      }
    });

    this.logInfo("Invitation created", { created });

    return this.mapToEntity(created);
  }

  async findByToken(token: string): Promise<Invitation | null> {
    const invitation = await prisma.invitation.findUnique({
      where: { token }
    });
    return invitation ? this.mapToEntity(invitation) : null;
  }

  async findByEmail(email: string): Promise<Invitation | null> {
    const invitation = await prisma.invitation.findFirst({
      where: { 
        email,
        isUsed: false,
        expiresAt: {
          gt: new Date()
        }
      }
    });
    return invitation ? this.mapToEntity(invitation) : null;
  }

  async markAsUsed(id: number): Promise<void> {
    await prisma.invitation.update({
      where: { id },
      data: { isUsed: true }
    });
  }

  async findActiveByEnterpriseId(enterpriseId: number): Promise<Invitation[]> {
    const invitations = await prisma.invitation.findMany({
      where: {
        enterpriseId,
        isUsed: false,
        expiresAt: {
          gt: new Date()
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    return invitations.map(this.mapToEntity);
  }

  async deleteExpired(): Promise<number> {
    const result = await prisma.invitation.deleteMany({
      where: {
        expiresAt: {
          lt: new Date()
        }
      }
    });
    return result.count;
  }

  private mapToEntity(invitation: any): Invitation {
    return new Invitation(
      invitation.id,
      invitation.email,
      invitation.token,
      'member',
      invitation.enterpriseId,
      invitation.invitedById,
      invitation.isUsed,
      invitation.expiresAt,
      invitation.createdAt,
      invitation.updatedAt
    );
  }
}