class InvalidRequestDataException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidRequestDataException';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, InvalidRequestDataException);
    }
  }
}

class ResourceNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResourceNotFoundException';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ResourceNotFoundException);
    }
  }
}

class ForbiddenException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenException';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ForbiddenException);
    }
  }
}

class UnauthorizedException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnauthorizedException';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, UnauthorizedException);
    }
  }
}

export { InvalidRequestDataException, ResourceNotFoundException, ForbiddenException, UnauthorizedException };