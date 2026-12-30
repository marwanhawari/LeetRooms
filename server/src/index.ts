import app from "./api/app";
import { PrismaClient } from "@prisma/client";
import { logger } from "./logger";

const PORT = Number(process.env.PORT) || 5050;
// Loopback by default: Caddy reverse-proxies to localhost:5050 in dev and prod.
// Set HOST only if the proxy runs on another machine.
const HOST = process.env.HOST || "127.0.0.1";
const prisma = new PrismaClient();

async function main() {
    app.listen(PORT, HOST, () =>
        logger.info(
            `Started API server at ${process.env.SERVER_URL} -> http://${HOST}:${PORT}`
        )
    );
}

main()
    .catch((error) => {
        logger.error(error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

export default prisma;
