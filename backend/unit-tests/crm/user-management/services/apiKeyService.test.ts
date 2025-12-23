import { ApiKeyService } from "../../../../src/crm/user-management/services/implementation/apiKeyService.js";
import { IApiKeyRepository } from "../../../../src/crm/user-management/repositories/interfaces/iApiKeyRepository.js";
import { IUserRepository } from "../../../../src/crm/user-management/repositories/interfaces/iUserRepository.js";
import { ApiKeyCreateRequest, ApiKeyResponse } from "../../../../src/crm/user-management/models/api-key-models.js";
import { User } from "../../../../src/crm/user-management/domain/user.js";
import { ApiKey } from "../../../../src/crm/user-management/domain/apiKey.js";
import {
  ForbiddenException,
  ResourceNotFoundException,
} from "../../../../src/core/audit/exceptions/exception.js";
import * as bcrypt from "bcrypt";
import * as crypto from "crypto";

jest.mock("bcrypt");
jest.mock("crypto");

describe("ApiKeyService", () => {
  let apiKeyService: ApiKeyService;
  let mockApiKeyRepository: jest.Mocked<IApiKeyRepository>;
  let mockUserRepository: jest.Mocked<IUserRepository>;

  const mockMemberRole = { id: 1, name: "member", description: "Member role", isActive: true };
  const mockAdminRole = { id: 2, name: "admin", description: "Admin role", isActive: true };

  beforeEach(() => {
    mockApiKeyRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findAllActive: jest.fn(),
      deleteById: jest.fn(),
      findUserByKeyHash: jest.fn(),
      findByKeyHash: jest.fn(),
    } as any;

    mockUserRepository = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as any;

    apiKeyService = new ApiKeyService(mockApiKeyRepository, mockUserRepository);

    jest.clearAllMocks();
  });

  describe("createApiKey", () => {
    const userId = 1;
    const createRequest = new ApiKeyCreateRequest("My API Key");

    it("should create API key successfully for user with member role", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      // Create a buffer that when converted to hex gives us the expected key
      const mockBuffer = Buffer.from([0xa1, 0xb2, 0xc3, 0xd4, 0xe5, 0xf6]);
      const mockGeneratedKey = mockBuffer.toString("hex"); // "a1b2c3d4e5f6"
      const mockHashedKey = "$2b$12$hashedkey123";

      mockUserRepository.findById.mockResolvedValue(mockUser);
      (crypto.randomBytes as jest.Mock).mockReturnValue(mockBuffer);
      (bcrypt.hash as jest.Mock).mockResolvedValue(mockHashedKey);

      const mockCreatedApiKey = {
        id: 1,
        name: "My API Key",
        keyHash: mockHashedKey,
        isActive: true,
        userId: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockApiKeyRepository.create.mockResolvedValue(mockCreatedApiKey as ApiKey);

      const result = await apiKeyService.createApiKey(userId, createRequest);

      expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
      expect(crypto.randomBytes).toHaveBeenCalledWith(32);
      expect(bcrypt.hash).toHaveBeenCalledWith(mockGeneratedKey, 12);
      expect(mockApiKeyRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: null,
          name: "My API Key",
          keyHash: mockHashedKey,
          isActive: true,
          userId: userId,
        })
      );
      expect(result).toHaveProperty("key", mockGeneratedKey);
      expect(result).toHaveProperty("name", "My API Key");
      expect(result).toHaveProperty("id", 1);
    });

    it("should throw ForbiddenException if user does not have member role", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockAdminRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow(ForbiddenException);
      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow(
        "Only member users can create API keys"
      );

      expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
      expect(crypto.randomBytes).not.toHaveBeenCalled();
      expect(mockApiKeyRepository.create).not.toHaveBeenCalled();
    });

    it("should throw ResourceNotFoundException if user does not exist", async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow(ResourceNotFoundException);
      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow(
        "User not found"
      );

      expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
      expect(mockApiKeyRepository.create).not.toHaveBeenCalled();
    });

    it("should throw InvalidRequestDataException if API key name is missing", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      const emptyNameRequest = new ApiKeyCreateRequest("");

      await expect(apiKeyService.createApiKey(userId, emptyNameRequest)).rejects.toThrow(
        "API key name is required"
      );

      expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
      expect(crypto.randomBytes).not.toHaveBeenCalled();
      expect(mockApiKeyRepository.create).not.toHaveBeenCalled();
    });

    it("should generate unique 32-byte random key", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      const mockBuffer = Buffer.from("1234567890abcdef1234567890abcdef", "hex");
      (crypto.randomBytes as jest.Mock).mockReturnValue(mockBuffer);
      (bcrypt.hash as jest.Mock).mockResolvedValue("$2b$12$hashedkey");

      const mockCreatedApiKey = {
        id: 1,
        name: "Test Key",
        keyHash: "$2b$12$hashedkey",
        isActive: true,
        userId: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockApiKeyRepository.create.mockResolvedValue(mockCreatedApiKey as ApiKey);

      await apiKeyService.createApiKey(userId, createRequest);

      expect(crypto.randomBytes).toHaveBeenCalledWith(32);
      expect(mockBuffer.toString("hex")).toBe("1234567890abcdef1234567890abcdef");
    });

    it("should hash the generated key with bcrypt", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      const mockKey = "";
      (crypto.randomBytes as jest.Mock).mockReturnValue(Buffer.from("", "hex"));
      (bcrypt.hash as jest.Mock).mockResolvedValue("$2b$12$hashedvalue");

      const mockCreatedApiKey = {
        id: 1,
        name: "Test Key",
        keyHash: "$2b$12$hashedvalue",
        isActive: true,
        userId: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockApiKeyRepository.create.mockResolvedValue(mockCreatedApiKey as ApiKey);

      await apiKeyService.createApiKey(userId, createRequest);

      expect(bcrypt.hash).toHaveBeenCalledWith(mockKey, 12);
    });

    it("should throw error if key generation fails", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      (crypto.randomBytes as jest.Mock).mockImplementation(() => {
        throw new Error("Random bytes generation failed");
      });

      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow();

      expect(mockApiKeyRepository.create).not.toHaveBeenCalled();
    });

    it("should throw error if hashing fails", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      (crypto.randomBytes as jest.Mock).mockReturnValue(Buffer.from("testkey", "hex"));
      (bcrypt.hash as jest.Mock).mockRejectedValue(new Error("Hashing failed"));

      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow("Hashing failed");

      expect(mockApiKeyRepository.create).not.toHaveBeenCalled();
    });

    it("should throw error if repository create fails", async () => {
      const mockUser = new User(userId, "user@test.com", "password", [mockMemberRole], 1);
      mockUserRepository.findById.mockResolvedValue(mockUser);

      (crypto.randomBytes as jest.Mock).mockReturnValue(Buffer.from("testkey", "hex"));
      (bcrypt.hash as jest.Mock).mockResolvedValue("$2b$12$hashedkey");
      mockApiKeyRepository.create.mockRejectedValue(new Error("Database error"));

      await expect(apiKeyService.createApiKey(userId, createRequest)).rejects.toThrow("Database error");
    });
  });

  describe("getUserApiKeys", () => {
    const userId = 1;

    it("should return all API keys for a user", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "hash1", true, userId, new Date(), new Date()),
        new ApiKey(2, "Key 2", "hash2", true, userId, new Date(), new Date()),
      ];

      mockApiKeyRepository.findByUserId.mockResolvedValue(mockApiKeys);

      const result = await apiKeyService.getUserApiKeys(userId);

      expect(mockApiKeyRepository.findByUserId).toHaveBeenCalledWith(userId);
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe("Key 1");
      expect(result[1].name).toBe("Key 2");
      expect(result[0]).not.toHaveProperty("keyHash");
    });

    it("should return empty array if user has no API keys", async () => {
      mockApiKeyRepository.findByUserId.mockResolvedValue([]);

      const result = await apiKeyService.getUserApiKeys(userId);

      expect(mockApiKeyRepository.findByUserId).toHaveBeenCalledWith(userId);
      expect(result).toEqual([]);
    });

    it("should not include keyHash in response", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "hash1", true, userId, new Date(), new Date()),
      ];

      mockApiKeyRepository.findByUserId.mockResolvedValue(mockApiKeys);

      const result = await apiKeyService.getUserApiKeys(userId);

      expect(result[0]).not.toHaveProperty("keyHash");
      expect(result[0]).toHaveProperty("id");
      expect(result[0]).toHaveProperty("name");
      expect(result[0]).toHaveProperty("isActive");
      expect(result[0]).toHaveProperty("createdAt");
    });

    it("should throw error if repository fails", async () => {
      mockApiKeyRepository.findByUserId.mockRejectedValue(new Error("Database error"));

      await expect(apiKeyService.getUserApiKeys(userId)).rejects.toThrow("Database error");
    });
  });

  describe("deleteApiKey", () => {
    const userId = 1;
    const apiKeyId = 10;

    it("should delete API key successfully when user owns it", async () => {
      const mockApiKey = new ApiKey(apiKeyId, "Key", "hash", true, userId, new Date(), new Date());
      mockApiKeyRepository.findById.mockResolvedValue(mockApiKey);
      mockApiKeyRepository.deleteById.mockResolvedValue(undefined);

      await apiKeyService.deleteApiKey(userId, apiKeyId);

      expect(mockApiKeyRepository.findById).toHaveBeenCalledWith(apiKeyId);
      expect(mockApiKeyRepository.deleteById).toHaveBeenCalledWith(apiKeyId);
    });

    it("should throw InvalidRequestDataException if userId is invalid", async () => {
      await expect(apiKeyService.deleteApiKey(0, apiKeyId)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(-1, apiKeyId)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(NaN, apiKeyId)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(1.5, apiKeyId)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );

      expect(mockApiKeyRepository.findById).not.toHaveBeenCalled();
    });

    it("should throw InvalidRequestDataException if apiKeyId is invalid", async () => {
      await expect(apiKeyService.deleteApiKey(userId, 0)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(userId, -1)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(userId, NaN)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );
      await expect(apiKeyService.deleteApiKey(userId, 1.5)).rejects.toThrow(
        "Invalid user ID or API key ID provided"
      );

      expect(mockApiKeyRepository.findById).not.toHaveBeenCalled();
    });

    it("should throw ResourceNotFoundException if API key does not exist", async () => {
      mockApiKeyRepository.findById.mockResolvedValue(null);

      await expect(apiKeyService.deleteApiKey(userId, apiKeyId)).rejects.toThrow(ResourceNotFoundException);
      await expect(apiKeyService.deleteApiKey(userId, apiKeyId)).rejects.toThrow(
        "API key not found"
      );

      expect(mockApiKeyRepository.findById).toHaveBeenCalledWith(apiKeyId);
      expect(mockApiKeyRepository.deleteById).not.toHaveBeenCalled();
    });

    it("should throw ForbiddenException if user does not own the API key", async () => {
      const differentUserId = 999;
      const mockApiKey = new ApiKey(apiKeyId, "Key", "hash", true, differentUserId, new Date(), new Date());
      mockApiKeyRepository.findById.mockResolvedValue(mockApiKey);

      await expect(apiKeyService.deleteApiKey(userId, apiKeyId)).rejects.toThrow(ForbiddenException);
      await expect(apiKeyService.deleteApiKey(userId, apiKeyId)).rejects.toThrow(
        "You can only delete your own API keys"
      );

      expect(mockApiKeyRepository.findById).toHaveBeenCalledWith(apiKeyId);
      expect(mockApiKeyRepository.deleteById).not.toHaveBeenCalled();
    });

    it("should throw error if repository delete fails", async () => {
      const mockApiKey = new ApiKey(apiKeyId, "Key", "hash", true, userId, new Date(), new Date());
      mockApiKeyRepository.findById.mockResolvedValue(mockApiKey);
      mockApiKeyRepository.deleteById.mockRejectedValue(new Error("Database error"));

      await expect(apiKeyService.deleteApiKey(userId, apiKeyId)).rejects.toThrow("Database error");
    });
  });

  describe("validateApiKey", () => {
    const plainApiKey = "plain_api_key_12345";

    it("should return user when valid API key is provided", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "$2b$12$hash1", true, 1, new Date(), new Date()),
        new ApiKey(2, "Key 2", "$2b$12$hash2", true, 2, new Date(), new Date()),
      ];

      const mockUser = {
        id: 1,
        email: "user@test.com",
        password: "password",
        enterpriseId: 1,
        enterprise: { id: 1, name: "Test Enterprise" },
      };

      mockApiKeyRepository.findAllActive.mockResolvedValue(mockApiKeys);
      (bcrypt.compare as jest.Mock).mockImplementation((plain, hash) => {
        return Promise.resolve(hash === "$2b$12$hash1");
      });
      mockApiKeyRepository.findUserByKeyHash.mockResolvedValue(mockUser);

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(mockApiKeyRepository.findAllActive).toHaveBeenCalled();
      expect(bcrypt.compare).toHaveBeenCalledWith(plainApiKey, "$2b$12$hash1");
      expect(mockApiKeyRepository.findUserByKeyHash).toHaveBeenCalledWith("$2b$12$hash1");
      expect(result).toEqual(mockUser);
    });

    it("should return null when no matching API key is found", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "$2b$12$hash1", true, 1, new Date(), new Date()),
      ];

      mockApiKeyRepository.findAllActive.mockResolvedValue(mockApiKeys);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(mockApiKeyRepository.findAllActive).toHaveBeenCalled();
      expect(bcrypt.compare).toHaveBeenCalled();
      expect(mockApiKeyRepository.findUserByKeyHash).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it("should return null when no active API keys exist", async () => {
      mockApiKeyRepository.findAllActive.mockResolvedValue([]);

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(mockApiKeyRepository.findAllActive).toHaveBeenCalled();
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it("should check all API keys until match is found", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "$2b$12$hash1", true, 1, new Date(), new Date()),
        new ApiKey(2, "Key 2", "$2b$12$hash2", true, 2, new Date(), new Date()),
        new ApiKey(3, "Key 3", "$2b$12$hash3", true, 3, new Date(), new Date()),
      ];

      const mockUser = {
        id: 2,
        email: "user2@test.com",
        password: "password",
        enterpriseId: 1,
        enterprise: { id: 1, name: "Test Enterprise" },
      };

      mockApiKeyRepository.findAllActive.mockResolvedValue(mockApiKeys);
      (bcrypt.compare as jest.Mock).mockImplementation((plain, hash) => {
        return Promise.resolve(hash === "$2b$12$hash2");
      });
      mockApiKeyRepository.findUserByKeyHash.mockResolvedValue(mockUser);

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(bcrypt.compare).toHaveBeenCalledTimes(2); // Should stop after finding match
      expect(mockApiKeyRepository.findUserByKeyHash).toHaveBeenCalledWith("$2b$12$hash2");
      expect(result).toEqual(mockUser);
    });

    it("should include enterprise in returned user", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "$2b$12$hash1", true, 1, new Date(), new Date()),
      ];

      const mockUser = {
        id: 1,
        email: "user@test.com",
        password: "password",
        enterpriseId: 5,
        enterprise: { id: 5, name: "Test Enterprise", address: "Test Address" },
      };

      mockApiKeyRepository.findAllActive.mockResolvedValue(mockApiKeys);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockApiKeyRepository.findUserByKeyHash.mockResolvedValue(mockUser);

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(result).toHaveProperty("enterprise");
      expect(result).toHaveProperty("enterpriseId", 5);
    });

    it("should return null if findAllActive fails", async () => {
      mockApiKeyRepository.findAllActive.mockRejectedValue(new Error("Database error"));

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(result).toBeNull();
    });

    it("should return null if findUserByKeyHash fails", async () => {
      const mockApiKeys: ApiKey[] = [
        new ApiKey(1, "Key 1", "$2b$12$hash1", true, 1, new Date(), new Date()),
      ];

      mockApiKeyRepository.findAllActive.mockResolvedValue(mockApiKeys);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockApiKeyRepository.findUserByKeyHash.mockRejectedValue(new Error("Database error"));

      const result = await apiKeyService.validateApiKey(plainApiKey);

      expect(result).toBeNull();
    });
  });
});
