export interface HealthCheck {
  database: { status: string };
  memory: { heapUsed: number; heapTotal: number };
  uptime: number;
}

export interface HealthResponse {
  checks: HealthCheck;
  timestamp: string;
}

export interface IHealthService {
  checkHealth(): Promise<HealthResponse>;
}