import { Request, Response } from "express";
import { ApiKeyController } from "../../../../src/crm/user-management/controllers/apiKeyController.js";
import { IApiKeyService } from "../../../../src/crm/user-management/services/interfaces/iApiKeyService.js";
import { ApiKeyCreateRequest, ApiKeyResponse, ApiKeyCreateResponse } from "../../../../src/crm/user-management/models/api-key-models.js";

describe("ApiKeyController", () => {
  let apiKeyController: ApiKeyController;
  let mockApiKeyService: jest.Mocked<IApiKeyService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let jsonMock: jest.Mock;
  let sendMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    mockApiKeyService = {
      createApiKey: jest.fn(),
      getUserApiKeys: jest.fn(),
      deleteApiKey: jest.fn(),
      validateApiKey: jest.fn(),
    } as any;

    apiKeyController = new ApiKeyController(mockApiKeyService);

    jsonMock = jest.fn();
    sendMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({
      json: jsonMock,
      send: sendMock,
    });

    mockRequest = {
      user: { id: 1 },
      body: {},
      params: {},
    } as any;

    mockResponse = {
      json: jsonMock,
      status: statusMock,
      send: sendMock,
    } as Response;

    jest.clearAllMocks();
  });

  describe("createApiKey", () => {
    it("should create API key and return 201 with key data", async () => {
      const createRequest = new ApiKeyCreateRequest("My API Key");
      mockRequest.body = createRequest;

      const mockCreatedApiKey = new ApiKeyCreateResponse(
        1,
        "My API Key",
        new Date(),
        true,
        "generated_api_key_12345"
      );

      mockApiKeyService.createApiKey.mockResolvedValue(mockCreatedApiKey);

      await apiKeyController.createApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(1, createRequest);
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockCreatedApiKey);
    });

    it("should extract userId from request.user", async () => {
      mockRequest.user = { id: 999 };
      mockRequest.body = new ApiKeyCreateRequest("Test Key");

      const mockCreatedApiKey = new ApiKeyCreateResponse(
        1,
        "Test Key",
        new Date(),
        true,
        "key123"
      );

      mockApiKeyService.createApiKey.mockResolvedValue(mockCreatedApiKey);

      await apiKeyController.createApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(999, expect.any(Object));
    });

    it("should pass request body to service", async () => {
      const requestBody = { name: "Custom Key Name" };
      mockRequest.body = requestBody;

      const mockCreatedApiKey = new ApiKeyCreateResponse(
        1,
        "Custom Key Name",
        new Date(),
        true,
        "key456"
      );

      mockApiKeyService.createApiKey.mockResolvedValue(mockCreatedApiKey);

      await apiKeyController.createApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(1, requestBody);
    });

    it("should throw error if service fails", async () => {
      mockRequest.body = new ApiKeyCreateRequest("Test Key");
      mockApiKeyService.createApiKey.mockRejectedValue(new Error("Service error"));

      await expect(
        apiKeyController.createApiKey(mockRequest as Request, mockResponse as Response)
      ).rejects.toThrow("Service error");

      expect(statusMock).not.toHaveBeenCalled();
      expect(jsonMock).not.toHaveBeenCalled();
    });

    it("should handle missing user in request", async () => {
      mockRequest.user = undefined;
      mockRequest.body = new ApiKeyCreateRequest("Test Key");

      const mockCreatedApiKey = new ApiKeyCreateResponse(
        1,
        "Test Key",
        new Date(),
        true,
        "key789"
      );

      mockApiKeyService.createApiKey.mockResolvedValue(mockCreatedApiKey);

      await apiKeyController.createApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.createApiKey).toHaveBeenCalledWith(undefined, expect.any(Object));
    });
  });

  describe("getUserApiKeys", () => {
    it("should return all API keys for user", async () => {
      const mockApiKeys: ApiKeyResponse[] = [
        new ApiKeyResponse(1, "Key 1", new Date(), true),
        new ApiKeyResponse(2, "Key 2", new Date(), true),
      ];

      mockApiKeyService.getUserApiKeys.mockResolvedValue(mockApiKeys);

      await apiKeyController.getUserApiKeys(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.getUserApiKeys).toHaveBeenCalledWith(1);
      expect(jsonMock).toHaveBeenCalledWith(mockApiKeys);
      expect(statusMock).not.toHaveBeenCalled();
    });

    it("should return empty array when no API keys exist", async () => {
      mockApiKeyService.getUserApiKeys.mockResolvedValue([]);

      await apiKeyController.getUserApiKeys(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.getUserApiKeys).toHaveBeenCalledWith(1);
      expect(jsonMock).toHaveBeenCalledWith([]);
    });

    it("should extract userId from request.user", async () => {
      mockRequest.user = { id: 555 };
      mockApiKeyService.getUserApiKeys.mockResolvedValue([]);

      await apiKeyController.getUserApiKeys(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.getUserApiKeys).toHaveBeenCalledWith(555);
    });

    it("should throw error if service fails", async () => {
      mockApiKeyService.getUserApiKeys.mockRejectedValue(new Error("Service error"));

      await expect(
        apiKeyController.getUserApiKeys(mockRequest as Request, mockResponse as Response)
      ).rejects.toThrow("Service error");

      expect(jsonMock).not.toHaveBeenCalled();
    });

    it("should handle missing user in request", async () => {
      mockRequest.user = undefined;
      mockApiKeyService.getUserApiKeys.mockResolvedValue([]);

      await apiKeyController.getUserApiKeys(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.getUserApiKeys).toHaveBeenCalledWith(undefined);
    });
  });

  describe("deleteApiKey", () => {
    it("should delete API key and return 204", async () => {
      mockRequest.params = { id: "10" };
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(1, 10);
      expect(statusMock).toHaveBeenCalledWith(204);
      expect(sendMock).toHaveBeenCalled();
    });

    it("should parse API key ID from params", async () => {
      mockRequest.params = { id: "999" };
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(1, 999);
    });

    it("should extract userId from request.user", async () => {
      mockRequest.user = { id: 777 };
      mockRequest.params = { id: "5" };
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(777, 5);
    });

    it("should throw error if service fails", async () => {
      mockRequest.params = { id: "10" };
      mockApiKeyService.deleteApiKey.mockRejectedValue(new Error("Service error"));

      await expect(
        apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response)
      ).rejects.toThrow("Service error");

      expect(statusMock).not.toHaveBeenCalled();
      expect(sendMock).not.toHaveBeenCalled();
    });

    it("should handle invalid API key ID", async () => {
      mockRequest.params = { id: "invalid" };
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(1, NaN);
    });

    it("should handle missing params", async () => {
      mockRequest.params = {};
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(1, NaN);
    });

    it("should handle missing user in request", async () => {
      mockRequest.user = undefined;
      mockRequest.params = { id: "10" };
      mockApiKeyService.deleteApiKey.mockResolvedValue(undefined);

      await apiKeyController.deleteApiKey(mockRequest as Request, mockResponse as Response);

      expect(mockApiKeyService.deleteApiKey).toHaveBeenCalledWith(undefined, 10);
    });
  });
});
