import {
  ApiKeyCreateRequest,
  ApiKeyResponse,
  ApiKeyCreateResponse,
} from "../../../../src/crm/user-management/models/api-key-models.js";

describe("API Key Models", () => {
  describe("ApiKeyCreateRequest", () => {
    it("should create ApiKeyCreateRequest with name", () => {
      const request = new ApiKeyCreateRequest("Test API Key");

      expect(request.name).toBe("Test API Key");
    });

    it("should create ApiKeyCreateRequest from body using toDto", () => {
      const body = { name: "Test API Key from Body" };

      const request = ApiKeyCreateRequest.toDto(body);

      expect(request).toBeInstanceOf(ApiKeyCreateRequest);
      expect(request.name).toBe("Test API Key from Body");
    });
  });

  describe("ApiKeyResponse", () => {
    it("should create ApiKeyResponse with all properties", () => {
      const createdAt = new Date();
      const response = new ApiKeyResponse(1, "My Key", createdAt, true);

      expect(response.id).toBe(1);
      expect(response.name).toBe("My Key");
      expect(response.createdAt).toBe(createdAt);
      expect(response.isActive).toBe(true);
    });

    it("should create ApiKeyResponse from apiKey object using toDto", () => {
      const createdAt = new Date();
      const apiKey = {
        id: 5,
        name: "Test Key",
        createdAt: createdAt,
        isActive: false,
      };

      const response = ApiKeyResponse.toDto(apiKey);

      expect(response).toBeInstanceOf(ApiKeyResponse);
      expect(response.id).toBe(5);
      expect(response.name).toBe("Test Key");
      expect(response.createdAt).toBe(createdAt);
      expect(response.isActive).toBe(false);
    });
  });

  describe("ApiKeyCreateResponse", () => {
    it("should create ApiKeyCreateResponse with all properties", () => {
      const createdAt = new Date();
      const response = new ApiKeyCreateResponse(
        1,
        "My Key",
        createdAt,
        true,
        "generated_key_12345"
      );

      expect(response.id).toBe(1);
      expect(response.name).toBe("My Key");
      expect(response.createdAt).toBe(createdAt);
      expect(response.isActive).toBe(true);
      expect(response.key).toBe("generated_key_12345");
    });

    it("should create ApiKeyCreateResponse from apiKey object using toDto", () => {
      const createdAt = new Date();
      const apiKey = {
        id: 10,
        name: "Created Key",
        createdAt: createdAt,
        isActive: true,
        key: "abcdef123456",
      };

      const response = ApiKeyCreateResponse.toDto(apiKey);

      expect(response).toBeInstanceOf(ApiKeyCreateResponse);
      expect(response.id).toBe(10);
      expect(response.name).toBe("Created Key");
      expect(response.createdAt).toBe(createdAt);
      expect(response.isActive).toBe(true);
      expect(response.key).toBe("abcdef123456");
    });
  });
});
