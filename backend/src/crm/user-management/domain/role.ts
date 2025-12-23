export class Role {
  constructor(
    public id: number | null,
    public name: string,
    public description: string | null = null,
    public isActive: boolean = true
  ) {}
}