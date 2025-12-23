import { Invitation } from "../../domain/invitation.js";

export interface InviteUserRequest {
  emails: string[];
  role: string;
  message?: string;
  enterpriseId: number; // Se agregó esta propiedad
}

export interface AcceptInvitationAutoLoginResult {
  user: any;
  token: string;
  frontendUrl: string;
  errorRedirectUrl?: string;
}

export interface IInvitationService {
  inviteUsers(enterpriseId: number, invitedById: number, request: InviteUserRequest): Promise<Invitation[]>;
  acceptInvitation(token: string, password: string): Promise<{ user: any; token: string }>;
  acceptInvitationAutoLogin(token: string): Promise<{ user: any; token: string }>;
  getActiveInvitations(user: any, enterpriseId?: number): Promise<Invitation[]>;
  resendInvitation(invitationId: number): Promise<void>;
  cancelInvitation(invitationId: number): Promise<void>;
}