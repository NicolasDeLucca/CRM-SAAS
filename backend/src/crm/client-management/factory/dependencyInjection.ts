import { IAccountRepository } from "../repositories/interfaces/iAccountRepository.js";
import { IAccountService } from "../services/interfaces/iAccountService.js";
import { IContactRepository } from "../repositories/interfaces/iContactRepository.js";
import { IContactService } from "../services/interfaces/iContactService.js";
import { IEnterpriseRepository } from "../repositories/interfaces/iEnterpriseRepository.js";
import { IEnterpriseService } from "../services/interfaces/iEnterpriseService.js";
import { IImageUploadService } from "../../../core/upload/interfaces/iImageUploadService.js";

import { AccountRepository } from "../repositories/implementation/accountRepository.js";
import { AccountService } from "../services/implementation/accountService.js";
import { ContactRepository } from "../repositories/implementation/contactRepository.js";
import { ContactService } from "../services/implementation/contactService.js";
import { EnterpriseRepository } from "../repositories/implementation/enterpriseRepository.js";
import { EnterpriseService } from "../services/implementation/enterpriseService.js";
import { ImageUploadService } from "../../../core/upload/implementation/imageUploadService.js";

import { AccountController } from "../controllers/accountController.js";
import { ContactController } from "../controllers/contactController.js";
import { EnterpriseController } from "../controllers/enterpriseController.js";

const contactRepository: IContactRepository = new ContactRepository();
const enterpriseRepository: IEnterpriseRepository = new EnterpriseRepository();
const accountRepository: IAccountRepository = new AccountRepository();

const imageUploadService: IImageUploadService = new ImageUploadService(enterpriseRepository);
const enterpriseService: IEnterpriseService = new EnterpriseService(enterpriseRepository, imageUploadService);

const accountService: IAccountService = new AccountService(accountRepository, contactRepository, enterpriseRepository);
const contactService: IContactService = new ContactService(contactRepository, accountRepository);

const enterpriseController = new EnterpriseController(enterpriseService);

const accountController = new AccountController(accountService);
const contactController = new ContactController(contactService);

export const Factory = {
  accountRepository,
  accountService,
  accountController,
  contactRepository,
  contactService,
  contactController,
  enterpriseRepository,
  enterpriseService,
  enterpriseController,
  imageUploadService
};