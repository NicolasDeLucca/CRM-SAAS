export class InvitationResponse {
  constructor(
    public id: number | null,
    public email: string,
    public role: string,
    public enterpriseId: number,
    public isUsed: boolean,
    public expiresAt: Date,
    public createdAt?: Date
  ) {}

  static toDto(invitation: any): InvitationResponse {
    return new InvitationResponse(
      invitation.id,
      invitation.email,
      invitation.role,
      invitation.enterpriseId,
      invitation.isUsed,
      invitation.expiresAt,
      invitation.createdAt
    );
  }
}

export class ApiKeyCreateRequest {
  constructor(
    public name: string
  ) {}

  static toDto(body: any): ApiKeyCreateRequest {
    return new ApiKeyCreateRequest(body.name);
  }
}

export class ApiKeyResponse {
  constructor(
    public id: number,
    public name: string,
    public createdAt: Date,
    public isActive: boolean
  ) {}

  static toDto(apiKey: any): ApiKeyResponse {
    return new ApiKeyResponse(
      apiKey.id,
      apiKey.name,
      apiKey.createdAt,
      apiKey.isActive
    );
  }
}

export class ApiKeyCreateResponse {
  constructor(
    public id: number,
    public name: string,
    public createdAt: Date,
    public isActive: boolean,
    public key: string
  ) {}

  static toDto(apiKey: any): ApiKeyCreateResponse {
    return new ApiKeyCreateResponse(
      apiKey.id,
      apiKey.name,
      apiKey.createdAt,
      apiKey.isActive,
      apiKey.key
    );
  }
}