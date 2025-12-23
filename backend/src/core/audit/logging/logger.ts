import winston from "winston";
import WinstonCloudWatch from "winston-cloudwatch";
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

const isProd = process.env.NODE_ENV === "production";
const newRelicEnabled = process.env.NEW_RELIC_ENABLED === 'true';

let newrelic: any = null;
if (newRelicEnabled) {
  try {
    newrelic = require('newrelic');
  } catch (error) {
    console.error('Failed to load New Relic for logger:', error);
  }
}

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    ),
  }),
];

if (isProd) {
  transports.push(
    new WinstonCloudWatch({
      logGroupName: process.env.AWS_LOG_GROUP || "app-logs",
      logStreamName: process.env.AWS_LOG_STREAM || "backend",
      awsRegion: process.env.AWS_REGION || "us-east-1",
      jsonMessage: true,
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.json(),
  defaultMeta: { service: "crm-backend" },
  transports,
});

if (newrelic) {
  logger.on('error', (error) => {
    try {
      newrelic.noticeError(error);
    } catch (err) {
      console.error('Failed to send error to New Relic:', err);
    }
  });
}

export default logger;
