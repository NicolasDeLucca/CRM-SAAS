import { Request, Response, NextFunction } from 'express';
import { ForbiddenException, InvalidRequestDataException, ResourceNotFoundException, UnauthorizedException } from './exception.js';    

const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof InvalidRequestDataException) {
    res.status(400).json({ error: err.message });
  }
  else if (err instanceof UnauthorizedException) {
    res.status(401).json({ error: err.message });
  }
  else if (err instanceof ForbiddenException) {
    res.status(403).json({ error: err.message });
  }
  else if (err instanceof ResourceNotFoundException) {
    res.status(404).json({ error: err.message });
  }
  else {
    res.status(500).json({ error: err.message });
  }
};

const handleNotFoundRoutes = (req: Request, res: Response, next: NextFunction) => {
  throw new ResourceNotFoundException(`Ruta '${req.originalUrl}' no encontrada`);
};

const validateIdParam = (paramName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const paramValue = req.params[paramName];
    if (!paramValue) {
      throw new InvalidRequestDataException(`Route parameter '${paramName}' not provided.`);
    }
    const numericValue = parseInt(paramValue, 10);
    if (isNaN(numericValue) || !Number.isInteger(numericValue) || numericValue <= 0) {
      throw new InvalidRequestDataException(
        `Parameter '${paramName}' must be a positive integer ID. Received value: ${paramValue}`
      );
    }
    req.params[paramName] = numericValue as any;
    next();
  };
};

const validateLeadStageParam = (req: Request, res: Response, next: NextFunction) => {
  const LEAD_STAGES = ['preparation', 'presentation', 'negotiation', 'sale', 'no_sale'];
  const stage = req.query.stage as string;
  if (!stage) {
    throw new InvalidRequestDataException(`Query parameter 'stage' not provided.`);
  }
  if (!LEAD_STAGES.includes(stage)) {
    throw new InvalidRequestDataException(
      `Parameter 'stage' must be one of the following values: ${LEAD_STAGES.join(', ')}. Received value: ${stage}`
    );
  }
  next();
};

export { errorHandler, handleNotFoundRoutes, validateIdParam, validateLeadStageParam };
