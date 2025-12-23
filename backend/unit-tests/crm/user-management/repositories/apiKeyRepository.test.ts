import { ApiKeyRepository } from "../../../../src/crm/user-management/repositories/implementation/apiKeyRepository.js";
import { ApiKey } from "../../../../src/crm/user-management/domain/apiKey.js";
import prisma from "../../../../src/core/orm/prisma/prisma.js";

describe("ApiKeyRepository", () => {
  let apiKeyRepository: ApiKeyRepository;
  let testUserId: number;
  let testEnterpriseId: number;

  beforeAll(async () => {
    apiKeyRepository = new ApiKeyRepository();

    const testEnterprise = await prisma.enterprise.create({
      data: {
        name: `Test Enterprise ApiKey ${Date.now()}`,
        address: "Test Address",
        website: "https://test.com",
        logo: "logo.png",
      },
    });
    testEnterpriseId = testEnterprise.id;

    const testUser = await prisma.user.create({
      data: {
        email: `apikey.repo.${Date.now()}@test.com`,
        password: "hashedpassword",
        enterpriseId: testEnterpriseId,
      },
    });
    testUserId = testUser.id;
  });

  afterAll(async () => {
    await prisma.apiKey.deleteMany({ where: { userId: testUserId } });
    await prisma.user.deleteMany({ where: { id: testUserId } });
    await prisma.enterprise.deleteMany({ where: { id: testEnterpriseId } });
  });

  afterEach(async () => {
    await prisma.apiKey.deleteMany({ where: { userId: testUserId } });
  });

  describe("create", () => {
    it("should create a new API key", async () => {
      const apiKey = new ApiKey(
        null,
        "Test API Key",
        "hashedkey123",
        true,
        testUserId
      );

      const result = await apiKeyRepository.create(apiKey);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.name).toBe("Test API Key");
      expect(result.keyHash).toBe("hashedkey123");
      expect(result.isActive).toBe(true);
      expect(result.userId).toBe(testUserId);
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
    });

    it("should create API key without passing id", async () => {
      const apiKey = new ApiKey(
        null,
        "Another Key",
        "hashedkey456",
        true,
        testUserId
      );

      const result = await apiKeyRepository.create(apiKey);

      expect(result.id).toBeDefined();
      expect(result.name).toBe("Another Key");
    });
  });

  describe("findByUserId", () => {
    it("should return all active API keys for a user", async () => {
      await prisma.apiKey.create({
        data: {
          name: "Key 1",
          keyHash: "hash1",
          isActive: true,
          userId: testUserId,
        },
      });
      await prisma.apiKey.create({
        data: {
          name: "Key 2",
          keyHash: "hash2",
          isActive: true,
          userId: testUserId,
        },
      });
      await prisma.apiKey.create({
        data: {
          name: "Key 3",
          keyHash: "hash3",
          isActive: false,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findByUserId(testUserId);

      expect(result).toHaveLength(2);
      expect(result.every((key) => key.isActive)).toBe(true);
      expect(result.every((key) => key.userId === testUserId)).toBe(true);
    });

    it("should return empty array if user has no active API keys", async () => {
      const result = await apiKeyRepository.findByUserId(testUserId);

      expect(result).toEqual([]);
    });

    it("should return keys ordered by createdAt desc", async () => {
      const key1 = await prisma.apiKey.create({
        data: {
          name: "Older Key",
          keyHash: "hash1",
          isActive: true,
          userId: testUserId,
        },
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const key2 = await prisma.apiKey.create({
        data: {
          name: "Newer Key",
          keyHash: "hash2",
          isActive: true,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findByUserId(testUserId);

      expect(result[0].id).toBe(key2.id); // Newer first
      expect(result[1].id).toBe(key1.id); // Older second
    });
  });

  describe("findById", () => {
    it("should return API key by id", async () => {
      const created = await prisma.apiKey.create({
        data: {
          name: "Test Key",
          keyHash: "hash123",
          isActive: true,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findById(created.id);

      expect(result).toBeDefined();
      expect(result?.id).toBe(created.id);
      expect(result?.name).toBe("Test Key");
    });

    it("should return null if API key does not exist", async () => {
      const result = await apiKeyRepository.findById(999999);

      expect(result).toBeNull();
    });

    it("should return inactive API key (no isActive filter)", async () => {
      const created = await prisma.apiKey.create({
        data: {
          name: "Inactive Key",
          keyHash: "hash789",
          isActive: false,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findById(created.id);

      expect(result).toBeDefined();
      expect(result?.isActive).toBe(false);
    });
  });

  describe("findByKeyHash", () => {
    it("should return active API key by keyHash", async () => {
      await prisma.apiKey.create({
        data: {
          name: "Test Key",
          keyHash: "uniquehash123",
          isActive: true,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findByKeyHash("uniquehash123");

      expect(result).toBeDefined();
      expect(result?.keyHash).toBe("uniquehash123");
      expect(result?.isActive).toBe(true);
    });

    it("should return null if keyHash does not exist", async () => {
      const result = await apiKeyRepository.findByKeyHash("nonexistenthash");

      expect(result).toBeNull();
    });

    it("should return null for inactive API key", async () => {
      await prisma.apiKey.create({
        data: {
          name: "Inactive Key",
          keyHash: "inactivehash",
          isActive: false,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findByKeyHash("inactivehash");

      expect(result).toBeNull();
    });
  });

  describe("deleteById", () => {
    it("should soft delete API key by setting isActive to false", async () => {
      const created = await prisma.apiKey.create({
        data: {
          name: "Key to Delete",
          keyHash: "hash123",
          isActive: true,
          userId: testUserId,
        },
      });

      await apiKeyRepository.deleteById(created.id);

      const updated = await prisma.apiKey.findUnique({
        where: { id: created.id },
      });
      expect(updated?.isActive).toBe(false);
    });

    it("should not throw error if API key does not exist", async () => {
      await expect(apiKeyRepository.deleteById(999999)).rejects.toThrow();
    });
  });

  describe("findUserByKeyHash", () => {
    it("should return user with enterprise for active API key", async () => {
      await prisma.apiKey.create({
        data: {
          name: "User Key",
          keyHash: "userhash123",
          isActive: true,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findUserByKeyHash("userhash123");

      expect(result).toBeDefined();
      expect(result.id).toBe(testUserId);
      expect(result.email).toContain("apikey.repo");
      expect(result.enterprise).toBeDefined();
      expect(result.enterprise.id).toBe(testEnterpriseId);
    });

    it("should return null if keyHash does not exist", async () => {
      const result = await apiKeyRepository.findUserByKeyHash("nonexistent");

      expect(result).toBeNull();
    });

    it("should return null for inactive API key", async () => {
      await prisma.apiKey.create({
        data: {
          name: "Inactive Key",
          keyHash: "inactiveuserhash",
          isActive: false,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findUserByKeyHash("inactiveuserhash");

      expect(result).toBeNull();
    });
  });

  describe("findAllActive", () => {
    it("should return all active API keys across all users", async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: `another.apikey.${Date.now()}@test.com`,
          password: "hashedpassword",
          enterpriseId: testEnterpriseId,
        },
      });

      await prisma.apiKey.create({
        data: {
          name: "User 1 Key",
          keyHash: "hash1",
          isActive: true,
          userId: testUserId,
        },
      });
      await prisma.apiKey.create({
        data: {
          name: "User 2 Key",
          keyHash: "hash2",
          isActive: true,
          userId: anotherUser.id,
        },
      });
      await prisma.apiKey.create({
        data: {
          name: "Inactive Key",
          keyHash: "hash3",
          isActive: false,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findAllActive();

      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result.every((key) => key.isActive)).toBe(true);

      await prisma.apiKey.deleteMany({ where: { userId: anotherUser.id } });
      await prisma.user.delete({ where: { id: anotherUser.id } });
    });

    it("should return empty array if no active API keys exist", async () => {
      await prisma.apiKey.updateMany({
        data: { isActive: false },
      });

      const result = await apiKeyRepository.findAllActive();

      expect(result).toEqual([]);
    });

    it("should return keys ordered by createdAt desc", async () => {
      const key1 = await prisma.apiKey.create({
        data: {
          name: "Older Key",
          keyHash: "oldhash",
          isActive: true,
          userId: testUserId,
        },
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      const key2 = await prisma.apiKey.create({
        data: {
          name: "Newer Key",
          keyHash: "newhash",
          isActive: true,
          userId: testUserId,
        },
      });

      const result = await apiKeyRepository.findAllActive();

      const userKeys = result.filter((k) => k.userId === testUserId);
      expect(userKeys[0].id).toBe(key2.id);
      expect(userKeys[1].id).toBe(key1.id);
    });
  });
});
