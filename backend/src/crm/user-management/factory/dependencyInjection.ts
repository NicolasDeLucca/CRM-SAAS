import { Factory as ClientFactory } from "../../client-management/factory/dependencyInjection.js";
import { IUserRepository } from "../repositories/interfaces/iUserRepository.js";
import { IUserService } from "../services/interfaces/iUserService.js";
import { IAuthService } from "../services/interfaces/iAuthService.js";
import { IApiKeyService } from "../services/interfaces/iApiKeyService.js";
import { IApiKeyRepository } from "../repositories/interfaces/iApiKeyRepository.js";
import { ITokenBlacklistService } from "../services/interfaces/iTokenBlacklistService.js";
import { IInvitationService } from "../services/interfaces/iInvitationService.js";
import { IInvitationRepository } from "../repositories/interfaces/iInvitationRepository.js";
import { IEmailService } from "../../../core/email/interfaces/iEmailService.js";

import { UserRepository } from "../repositories/implementation/userRepository.js";
import { ApiKeyRepository } from "../repositories/implementation/apiKeyRepository.js";
import { InvitationRepository } from "../repositories/implementation/invitationRepository.js";
import { TokenBlacklistRepository } from "../repositories/implementation/tokenBlacklistRepository.js";
import { UserService } from "../services/implementation/userService.js";
import { AuthService } from "../services/implementation/authService.js";
import { ApiKeyService } from "../services/implementation/apiKeyService.js";
import { TokenBlacklistService } from "../services/implementation/tokenBlacklistService.js";
import { InvitationService } from "../services/implementation/invitationService.js";
import { EmailService } from "../../../core/email/implementation/emailService.js";

import { UserController } from "../controllers/userController.js";
import { AuthController } from "../controllers/authController.js";
import { ApiKeyController } from "../controllers/apiKeyController.js";
import { InvitationController } from "../controllers/invitationController.js";
import { AuthMiddleware } from "../auth/authMiddleware.js";

import prisma from "../../../core/orm/prisma/prisma.js";

let userRepository: IUserRepository;
let apiKeyRepository: IApiKeyRepository;
let invitationRepository: IInvitationRepository;
let tokenBlacklistRepository: TokenBlacklistRepository;
let emailService: IEmailService;
let tokenBlacklistService: ITokenBlacklistService;
let userService: IUserService;
let authService: IAuthService;
let apiKeyService: IApiKeyService;
let invitationService: IInvitationService;
let userController: UserController;
let authController: AuthController;
let apiKeyController: ApiKeyController;
let invitationController: InvitationController;
let authMiddleware: AuthMiddleware;

function initializeDependencies() {
  userRepository = new UserRepository();
  apiKeyRepository = new ApiKeyRepository();
  invitationRepository = new InvitationRepository();
  tokenBlacklistRepository = new TokenBlacklistRepository();

  emailService = new EmailService();
  tokenBlacklistService = new TokenBlacklistService(tokenBlacklistRepository);
  userService = new UserService(userRepository, ClientFactory.enterpriseService);
  authService = new AuthService(userRepository, tokenBlacklistService);
  apiKeyService = new ApiKeyService(apiKeyRepository, userRepository);
  invitationService = new InvitationService(
    invitationRepository,
    userRepository,
    emailService,
    ClientFactory.enterpriseService,
    authService
  );

  userController = new UserController(userService);
  authController = new AuthController(authService);
  apiKeyController = new ApiKeyController(apiKeyService);
  invitationController = new InvitationController(invitationService);

  authMiddleware = new AuthMiddleware(authService, apiKeyService);
}

export { initializeDependencies };

export const Factory = {
  get userRepository() { return userRepository; },
  get apiKeyRepository() { return apiKeyRepository; },
  get invitationRepository() { return invitationRepository; },
  get emailService() { return emailService; },
  get tokenBlacklistService() { return tokenBlacklistService; },
  get userService() { return userService; },
  get authService() { return authService; },
  get apiKeyService() { return apiKeyService; },
  get invitationService() { return invitationService; },
  get userController() { return userController; },
  get authController() { return authController; },
  get apiKeyController() { return apiKeyController; },
  get invitationController() { return invitationController; },
  get authMiddleware() { return authMiddleware; }
};