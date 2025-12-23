import { Request, Response } from "express";
import { IInvitationService } from "../services/interfaces/iInvitationService.js";
import { InviteUserRequest } from "../services/interfaces/iInvitationService.js";
import { InvitationResponse } from "../models/auth-models.js";

export class InvitationController {
  constructor(private invitationService: IInvitationService) {}

  async inviteUsers(req: Request, res: Response): Promise<void> {
    const request: InviteUserRequest = req.body;
    const user = (req as any).user;

    const { enterpriseId } = request;

    const result = await this.invitationService.inviteUsers(
      enterpriseId,
      user.id,
      request
    );

    res.status(201).json({
      success: true,
      message: `${result.length} invitations sent successfully`,
      data: result.map(invitation => InvitationResponse.toDto(invitation))
    });
  }

  async acceptInvitation(req: Request, res: Response): Promise<void> {
    const { token, password } = req.body;
    const result = await this.invitationService.acceptInvitation(token, password);
    
    res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      data: result
    });
  }

  async acceptInvitationAutoLogin(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.query;
      const result = await this.invitationService.acceptInvitationAutoLogin(token as string);
      
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      const redirectUrl = `${frontendUrl}/dashboard?token=${result.token}&welcome=true`;
      res.redirect(redirectUrl);
    } catch (error: any) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:4200';
      const errorMessage = encodeURIComponent(error.message || "Invalid invitation");
      res.redirect(`${frontendUrl}/auth/login?error=${errorMessage}`);
    }
  }

  async getActiveInvitations(req: Request, res: Response): Promise<void> {
    const user = (req as any).user;
    const { enterpriseId } = req.query;

    const invitations = await this.invitationService.getActiveInvitations(user, Number(enterpriseId));

    res.status(200).json({
      success: true,
      data: invitations.map(invitation => InvitationResponse.toDto(invitation))
    });
  }
}