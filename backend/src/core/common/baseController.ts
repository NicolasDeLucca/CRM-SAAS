import { Request } from "express";

export class CommonErrors {
  static invalidId(entity: string) {
    return { error: `Invalid ${entity} ID provided`, statusCode: 400 };
  }

  static notFound(entity: string) {
    return { error: `${entity} not found`, statusCode: 404 };
  }

  static accessDenied(message = "Access denied") {
    return { error: message, statusCode: 403 };
  }

  static validationError(message: string) {
    return { error: message, statusCode: 400 };
  }

  static unauthorized(message = "Unauthorized") {
    return { error: message, statusCode: 401 };
  }

  static conflict(message: string) {
    return { error: message, statusCode: 409 };
  }

  static internal(message = "Internal server error") {
    return { error: message, statusCode: 500 };
  }
}

export class ValidationUtils {
  static isValidId(id: string | undefined): boolean {
    return !!(id && !isNaN(Number(id)) && Number(id) > 0);
  }

  static parseId(id: string | undefined): number | null {
    if (!this.isValidId(id)) return null;
    return Number(id);
  }

  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

export abstract class BaseController {
  protected handleError(error: unknown, entityName: string) {
    if (error instanceof Error) {
      console.error(`Error in ${entityName} controller:`, error.message);
      return CommonErrors.internal(error.message);
    }
    console.error(`Unknown error in ${entityName} controller:`, error);
    return CommonErrors.internal();
  }

  protected validateId(id: string | undefined, entityName: string) {
    if (!ValidationUtils.isValidId(id)) {
      return CommonErrors.invalidId(entityName);
    }
    return null;
  }
}