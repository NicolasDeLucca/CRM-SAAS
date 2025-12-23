import { Request, Response } from "express";
import { IAccountService } from "../services/interfaces/iAccountService.js";
import { AccountCreateInDto, AccountUpdateDto } from "../models/account-models.js";

export class AccountController {
  constructor(private service: IAccountService) {}

  async create(req: Request, res: Response) {
    const dto = AccountCreateInDto.toDto(req.body);
    const createdAccount = await this.service.createAccount(dto);
    res.status(201).json(createdAccount);
  }

  async list(req: Request, res: Response) {
    const accountsToRetrieve = req.isEnterpriseScoped && req.enterpriseId
      ? await this.service.getAccountsByEnterprise(req.enterpriseId)
      : await this.service.getAccounts();
    res.json(accountsToRetrieve);
  }

  async listPaginated(req: Request, res: Response) {
    const page = parseInt(req.query.page as string) || 1;
    const size = parseInt(req.query.size as string) || 10;
    const paginatedAccounts = req.isEnterpriseScoped && req.enterpriseId
      ? await this.service.getAccountsByEnterprisePaginated(req.enterpriseId, { page, size })
      : await this.service.getAccountsPaginated({ page, size });
    res.json(paginatedAccounts);
  }

  async getById(req: Request, res: Response) {
    const { id } = req.params;
    const accountToRetrieve = req.isEnterpriseScoped && req.enterpriseId
      ? await this.service.getAccountByIdAndEnterprise(Number(id), req.enterpriseId)
      : await this.service.getAccountById(Number(id));
    res.json(accountToRetrieve);
  }

  public async listTopAccounts(req: Request, res: Response) {
    const topAccounts = req.isEnterpriseScoped && req.enterpriseId
      ? await this.service.getTopAccountsByEnterprise(req.enterpriseId)
      : await this.service.getTopAccounts();
    res.json(topAccounts);
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const dto = AccountUpdateDto.toDto(req.body);
    const updatedAccount = req.isEnterpriseScoped && req.enterpriseId
      ? await this.service.updateAccountByEnterprise(Number(id), req.enterpriseId, dto)
      : await this.service.updateAccount(Number(id), dto);
    res.json(updatedAccount);
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    if (req.isEnterpriseScoped && req.enterpriseId) {
      await this.service.deleteAccountByEnterprise(Number(id), req.enterpriseId);
    } else {
      await this.service.deleteAccount(Number(id));
    }
    res.status(204).send();
  }
}
