import { Request, Response } from "express";
import pino from "pino";

const LOG_LEVEL = process.env.LOG_LEVEL || "trace";

const logger = pino({
    level: LOG_LEVEL,
    timestamp: pino.stdTimeFunctions.isoTime,
    transport: {
        targets: [
            {
                level: LOG_LEVEL,
                target: "pino/file",
                options: {
                    destination: `./logs/${new Date()
                        .toISOString()
                        .substring(0, 10)}.log`,
                    mkdir: true,
                },
            },
            { level: LOG_LEVEL, target: "pino/file", options: { destination: 1 } },
        ],
    },
});

const httplog = require("pino-http")({
    logger: logger,
    level: LOG_LEVEL,
    redact: {
        paths: [`req.headers["x-forwarded-for"]`],
    },
    customLogLevel: (req: Request, res: Response, error: Error) => {
        if (res.statusCode >= 500 || error) {
            return "error";
        }
        if (res.statusCode >= 400) {
            return "warn";
        }
        return "trace";
    },
    customErrorMessage: (req: Request, res: Response, error: Error) => {
        return error.message;
    },
});

export { httplog, logger };
