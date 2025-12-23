import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { LoggerService } from "../../../../core/audit/logging/loggerService.js";
import { InvalidRequestDataException, ResourceNotFoundException, ForbiddenException } from "../../../../core/audit/exceptions/exception.js";
import { IInvitationService, InviteUserRequest } from "../interfaces/iInvitationService.js";
import { IInvitationRepository } from "../../repositories/interfaces/iInvitationRepository.js";
import { IUserRepository } from "../../repositories/interfaces/iUserRepository.js";
import { IEmailService } from "../../../../core/email/interfaces/iEmailService.js";
import { IEnterpriseService } from "../../../client-management/services/interfaces/iEnterpriseService.js";
import { IAuthService } from "../interfaces/iAuthService.js";
import { Invitation } from "../../domain/invitation.js";
import { UserCreateInDto } from "../../models/user-models.js";

export class InvitationService extends LoggerService implements IInvitationService {
  
  private static temporaryPasswords: Map<string, string> = new Map();

  constructor(
    private invitationRepo: IInvitationRepository,
    private userRepo: IUserRepository,
    private emailService: IEmailService,
    private enterpriseService: IEnterpriseService,
    private authService: IAuthService
  ) {
    super("InvitationService");
  }

  private generateRandomPassword(): string {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  }

  async inviteUsers(
    enterpriseId: number,
    invitedById: number,
    request: InviteUserRequest
  ): Promise<Invitation[]> {
    if (!request.emails || request.emails.length === 0) {
      this.logWarn("No emails provided for invitation");
      throw new InvalidRequestDataException("No emails provided for invitation");
    }

    this.logInfo("Creating user invitations", { 
      enterpriseId, 
      invitedById, 
      emailCount: request.emails.length 
    });

    try {
      const enterprise = await this.enterpriseService.getEnterpriseById(enterpriseId);
      if (!enterprise) {
        throw new ResourceNotFoundException("Enterprise not found");
      }

      const inviter = await this.userRepo.findById(invitedById);
      if (!inviter) {
        throw new ResourceNotFoundException("Inviter user not found");
      }

      const validRoles = ["MEMBER"];
      const normalizedRole = request.role.toUpperCase();
      if (!validRoles.map(role => role.toUpperCase()).includes(normalizedRole)) {
        throw new InvalidRequestDataException(`Invalid role: ${request.role}`);
      }

      const roleToAssign = validRoles.find(role => role.toUpperCase() === normalizedRole);
      if (!roleToAssign) {
        throw new InvalidRequestDataException(`Role not found: ${request.role}`);
      }

      const invitations: Invitation[] = [];
      const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

      for (const email of request.emails) {
        const existingUser = await this.userRepo.findByEmail(email);
        this.logInfo("Debugging existingUser value", { email, existingUser });
        if (existingUser) {
          this.logWarn("User already exists, skipping invitation", { email });
          continue;
        }

        const existingInvitation = await this.invitationRepo.findByEmail(email);
        if (existingInvitation) {
          this.logWarn("Active invitation already exists, skipping", { email });
          continue;
        }

        const generatedPassword = this.generateRandomPassword();
        const hashedPassword = await bcrypt.hash(generatedPassword, 12);

        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        InvitationService.temporaryPasswords.set(token, hashedPassword);

        const invitation = new Invitation(
          null,
          email,
          token,
          request.role,
          enterpriseId,
          invitedById,
          false,
          expiresAt
        );

        const createdInvitation = await this.invitationRepo.create(invitation);
        invitations.push(createdInvitation);

        const invitationLink = `${baseUrl}/invitations/accept-invitation?token=${token}`;
        await this.emailService.sendInvitationEmail(
          email,
          inviter.email,
          enterprise.name,
          invitationLink,
          generatedPassword,
          request.message
        );
      }

      this.logInfo("User invitations created successfully", { 
        count: invitations.length,
        enterpriseId 
      });

      return invitations;
    } catch (error) {
      this.logError("Error creating user invitations", { error, enterpriseId });
      throw error;
    }
  }

  async acceptInvitationAutoLogin(token: string): Promise<{ user: any; token: string }> {
    this.logInfo("Processing auto-login invitation acceptance", { token: token.substring(0, 8) + "..." });

    try {
      const invitation = await this.invitationRepo.findByToken(token);
      if (!invitation) {
        throw new ResourceNotFoundException("Invitation not found or expired");
      }

      if (invitation.isUsed) {
        throw new InvalidRequestDataException("Invitation has already been used");
      }

      if (invitation.expiresAt < new Date()) {
        throw new InvalidRequestDataException("Invitation has expired");
      }

      const existingUser = await this.userRepo.findByEmail(invitation.email);
      if (existingUser) {
        throw new InvalidRequestDataException("User already exists");
      }

      const hashedPassword = InvitationService.temporaryPasswords.get(token);
      if (!hashedPassword) {
        throw new ResourceNotFoundException("Invitation data corrupted - password not found");
      }

      const userToCreate = new UserCreateInDto(
        invitation.email,
        hashedPassword,
        [{
          name: invitation.role,
          id: 0,
          description: null,
          permissions: {},
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        }],
        invitation.enterpriseId
      );

      const createdUser = await this.userRepo.create(userToCreate.toEntity());
      
      this.logInfo("User created successfully for invitation", {
        createdUserId: createdUser.id,
        createdUserEmail: createdUser.email,
        createdUserRoles: createdUser.roles.map(role => role.name),
        invitationEmail: invitation.email,
        invitationRole: invitation.role
      });

      InvitationService.temporaryPasswords.delete(token);

      await this.invitationRepo.markAsUsed(invitation.id!);

      const authToken = this.authService.generateToken(createdUser);
      
      this.logInfo("Auth token generated for new user", {
        userId: createdUser.id,
        email: createdUser.email,
        tokenPrefix: authToken.substring(0, 20) + "..."
      });

      this.logInfo("Auto-login invitation accepted successfully", { 
        userId: createdUser.id,
        email: createdUser.email 
      });

      return {
        user: {
          id: createdUser.id,
          email: createdUser.email,
          roles: createdUser.roles.map(role => ({
            id: role.id,
            name: role.name,
            description: role.description,
            permissions: role.permissions,
            isActive: role.isActive,
            createdAt: role.createdAt,
            updatedAt: role.updatedAt
          })),
          enterpriseId: createdUser.enterpriseId
        },
        token: authToken
      };
    } catch (error) {
      this.logError("Error accepting auto-login invitation", { error, token: token.substring(0, 8) + "..." });
      throw error;
    }
  }

  async acceptInvitation(token: string, password: string): Promise<{ user: any; token: string }> {
    this.logInfo("Processing invitation acceptance", { token: token.substring(0, 8) + "..." });

    try {
      const invitation = await this.invitationRepo.findByToken(token);
      if (!invitation) {
        throw new ResourceNotFoundException("Invitation not found or expired");
      }

      if (invitation.isUsed) {
        throw new InvalidRequestDataException("Invitation has already been used");
      }

      if (invitation.expiresAt < new Date()) {
        throw new InvalidRequestDataException("Invitation has expired");
      }

      const existingUser = await this.userRepo.findByEmail(invitation.email);
      if (existingUser) {
        throw new InvalidRequestDataException("User already exists");
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const userToCreate = new UserCreateInDto(
        invitation.email,
        hashedPassword,
        [{
          name: invitation.role,
          id: 0,
          description: null,
          permissions: {},
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date()
        }],
        invitation.enterpriseId
      );

      const createdUser = await this.userRepo.create(userToCreate.toEntity());

      await this.invitationRepo.markAsUsed(invitation.id!);

      const authToken = this.authService.generateToken(createdUser);

      this.logInfo("Invitation accepted successfully", { 
        userId: createdUser.id,
        email: createdUser.email 
      });

      const roleToAssign = {
        name: invitation.role,
        id: 0,
        description: null,
        permissions: {},
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      return {
        user: {
          id: createdUser.id,
          email: createdUser.email,
          roles: [roleToAssign],
          enterpriseId: createdUser.enterpriseId
        },
        token: authToken
      };
    } catch (error) {
      this.logError("Error accepting invitation", { error, token: token.substring(0, 8) + "..." });
      throw error;
    }
  }

  async getActiveInvitations(user: any, enterpriseId?: number): Promise<Invitation[]> {
    // Validation: Check if enterprise ID is provided
    if (!enterpriseId) {
      throw new InvalidRequestDataException("Enterprise ID is required");
    }

    this.logInfo("Fetching active invitations", { userId: user.id, enterpriseId });

    // Validation: Ensure the user has access to the enterprise
    if (user.enterpriseId !== enterpriseId) {
      throw new ForbiddenException("User does not have access to this enterprise");
    }

    return await this.invitationRepo.findActiveByEnterpriseId(enterpriseId);
  }

  async resendInvitation(invitationId: number): Promise<void> {
    this.logInfo("Resending invitation", { invitationId });
    throw new ResourceNotFoundException("Resend invitation method not implemented");
  }

  async cancelInvitation(invitationId: number): Promise<void> {
    this.logInfo("Canceling invitation", { invitationId });
    throw new ResourceNotFoundException("Cancel invitation method not implemented");
  }
}