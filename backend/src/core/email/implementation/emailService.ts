import nodemailer from 'nodemailer';
import { LoggerService } from '../../audit/logging/loggerService.js';
import { IEmailService } from '../interfaces/iEmailService.js';

export class EmailService extends LoggerService implements IEmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    super("EmailService");
    this.transporter = this.initializeTransporter();
  }

  private initializeTransporter(): nodemailer.Transporter {
    const emailProvider = process.env.EMAIL_PROVIDER || 'smtp';

    this.logInfo("Initializing email transporter", {
      provider: emailProvider,
      smtpHost: process.env.SMTP_HOST,
      smtpPort: process.env.SMTP_PORT,
      smtpUser: process.env.SMTP_USER,
      smtpSecure: process.env.SMTP_SECURE,
    });

    if (emailProvider === 'gmail') {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
      this.logInfo("Gmail transporter initialized");
      return transporter;
    } else {
      const smtpHost = process.env.SMTP_HOST && process.env.SMTP_HOST.trim() !== '' ? process.env.SMTP_HOST.trim() : 'localhost';
      this.logInfo("Final SMTP_HOST value before assignment", { smtpHost });
      const config: any = {
        host: smtpHost,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
      };

      this.logInfo("Raw SMTP_HOST value", { rawValue: process.env.SMTP_HOST });

      if (process.env.SMTP_USER) {
        config.auth = {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        };
      }

      this.logInfo("SMTP transporter configuration", { config });
      this.logInfo("SMTP transporter configuration before initialization", {
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: config.auth,
      });
      const transporter = nodemailer.createTransport(config);
      this.logInfo("SMTP transporter initialized", { provider: emailProvider });
      return transporter;
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      this.logInfo("Email transporter connection verified successfully");
      return true;
    } catch (error) {
      this.logError("Email transporter connection verification failed", { error });
      return false;
    }
  }

  async sendInvitationEmail(
    to: string,
    inviterName: string,
    enterpriseName: string,
    invitationLink: string,
    generatedPassword: string,
    customMessage?: string
  ): Promise<void> {
    try {
      // Verificar conexión antes de enviar
      const isConnected = await this.verifyConnection();
      if (!isConnected) {
        throw new Error("Email transporter connection failed");
      }

      const subject = `Invitación a unirse a ${enterpriseName}`;
      
      const htmlContent = this.generateInvitationEmailTemplate(
        inviterName,
        enterpriseName,
        invitationLink,
        generatedPassword,
        customMessage
      );

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@crmapp.com',
        to,
        subject,
        html: htmlContent
      };

      const info = await this.transporter.sendMail(mailOptions);
      this.logInfo("Invitation email sent successfully", { 
        to, 
        messageId: info.messageId,
        enterpriseName 
      });
    } catch (error) {
      this.logError("Failed to send invitation email", { 
        error, 
        to, 
        enterpriseName 
      });
      throw error;
    }
  }

  private generateInvitationEmailTemplate(
    inviterName: string,
    enterpriseName: string,
    invitationLink: string,
    generatedPassword: string,
    customMessage?: string
  ): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invitación a ${enterpriseName}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #007bff; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f8f9fa; }
          .button { 
            display: inline-block; 
            padding: 12px 24px; 
            background-color: #007bff; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
            font-weight: bold; 
          }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>¡Has sido invitado a unirte a ${enterpriseName}!</h1>
          </div>
          
          <div class="content">
            <p>Hola,</p>
            
            <p><strong>${inviterName}</strong> te ha invitado a unirte a <strong>${enterpriseName}</strong> en nuestro sistema CRM.</p>
            
            ${customMessage ? `<p><em>"${customMessage}"</em></p>` : ''}
            
            <p>Para aceptar la invitación y crear tu cuenta, haz clic en el siguiente enlace:</p>
            
            <div style="text-align: center;">
              <a href="${invitationLink}" style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: #ffffff; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0;">Aceptar Invitación</a>
            </div>
            
            <p>O copia y pega este enlace en tu navegador:</p>
            <p style="word-break: break-all; color: #007bff;">${invitationLink}</p>
            
            <div style="background-color: #f1f3f4; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p><strong>🔑 Tu contraseña de acceso:</strong></p>
              <p style="font-family: monospace; font-size: 16px; background-color: white; padding: 10px; border: 1px solid #ddd; border-radius: 3px;"><strong>${generatedPassword}</strong></p>
              <p style="font-size: 12px; color: #666;">Guarda esta contraseña en un lugar seguro. Podrás cambiarla después de tu primer acceso.</p>
            </div>
            
            <p><strong>Importante:</strong> Este enlace expirará en 7 días y solo puede ser usado una vez.</p>
            
            <p>Si no esperabas esta invitación, puedes ignorar este email de forma segura.</p>
            
            <p>¡Esperamos verte pronto en el equipo!</p>
            
            <p>Saludos,<br>El equipo de ${enterpriseName}</p>
          </div>
          
          <div class="footer">
            <p>Este es un email automático, por favor no respondas a esta dirección.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}
