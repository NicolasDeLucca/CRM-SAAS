import { User } from "../domain/user.js";
import { Role } from "@prisma/client";

export class UserCreateInDto {
    constructor(
        public email: string,
        public password: string,
        public roles: Role[],
        public enterpriseId: number | null
    ) {}

    static toDto(user: User | any): UserCreateInDto {
        if (user.roles && Array.isArray(user.roles)) {
            return new UserCreateInDto(
                user.email,
                user.password,
                user.roles,
                user.enterpriseId
            );
        }
        
        const roles = user.role ? [user.role] : [];
        return new UserCreateInDto(
            user.email,
            user.password,
            roles,
            user.enterpriseId || null
        );
    }

    public toEntity(): User {
        return new User(
            null,
            this.email,
            this.password,
            this.roles,
            this.enterpriseId
        );
    }
}

export class UserCreateOutDto {
    constructor(
        public id: number | null,
        public email: string,
        public roles: Role[],
        public enterpriseId: number | null
    ) {}

    public static toDto(user: User): UserCreateOutDto {
        return new UserCreateOutDto(
            user.id, 
            user.email, 
            user.roles,
            user.enterpriseId
        );
    }
}

export class UserRetrievalDto {
    constructor(
        public email: string,
        public roles: Role[],
        public enterpriseId: number | null 
    ) {}

    public static toDto(user: User): UserRetrievalDto {
        return new UserRetrievalDto(
            user.email,
            user.roles,
            user.enterpriseId
        );
    }
}

export class LoginRequest {
    constructor(
        public email: string,
        public password: string
    ) {}

    static toDto(body: any): LoginRequest {
        return new LoginRequest(
            body.email,
            body.password
        );
    }
}

export class LoginResponse {
    constructor(
        public token: string,
        public user: UserRetrievalDto,
        public expiresAt: Date
    ) {}

    static toDto(data: any): LoginResponse {
        return new LoginResponse(
            data.token,
            UserRetrievalDto.toDto(data.user),
            data.expiresAt
        );
    }
}