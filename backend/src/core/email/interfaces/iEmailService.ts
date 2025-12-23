export interface IEmailService {
  sendInvitationEmail(
    to: string, 
    inviterName: string, 
    enterpriseName: string, 
    invitationLink: string,
    generatedPassword: string,
    customMessage?: string
  ): Promise<void>;
}