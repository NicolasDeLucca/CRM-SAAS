import { Request, Response } from "express";
import { IContactService } from "../services/interfaces/iContactService.js";

export class ContactController {
  constructor(private service: IContactService) {}

  async create(req: Request, res: Response) {
    const createdContact = await this.service.createContact(req.body, req);
    res.status(201).json(createdContact);
  }

  async listByAccount(req: Request, res: Response) {
    const { accountId } = req.params;
    const contacts = await this.service.getContactsByAccount(Number(accountId), req);
    res.json(contacts);
  }

  async getById(req: Request, res: Response) {
    const { id } = req.params;
    const contact = await this.service.getContactById(Number(id), req);
    res.json(contact);
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const updatedContact = await this.service.updateContact(Number(id), req.body, req);
    res.json(updatedContact);
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    await this.service.deleteContact(Number(id), req);
    res.status(204).send();
  }
}
