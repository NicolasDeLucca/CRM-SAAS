import { Request, Response } from "express";
import { IUserService } from "../services/interfaces/iUserService.js";
import { UserCreateInDto } from "../models/user-models.js";

export class UserController {
  constructor(private service: IUserService) {}

  async create(req: Request, res: Response) {
    const dto = UserCreateInDto.toDto(req.body);
    const createdUser = await this.service.createUser(dto);
    res.status(201).json(createdUser);
  }

  async getById(req: Request, res: Response) {
    const { id } = req.params;
    const userToRetrieve = await this.service.getUserById(Number(id));
    res.json(userToRetrieve);
  }

  async getByEmail(req: Request, res: Response) {
    const { email } = req.params;
    const userToRetrieve = await this.service.getUserByEmail(email);
    res.json(userToRetrieve);
  }

  async getAll(req: Request, res: Response) {
    const users = await this.service.getAllUsers();
    res.json(users);
  }
}