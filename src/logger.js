import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, "..", "logs");

fs.mkdirSync(logsDir, { recursive: true });

const accessLogPath = path.join(logsDir, "access.log");
export const accessLogStream = fs.createWriteStream(accessLogPath, { flags: "a" });

export function logError(message, err) {
  const line = `${new Date().toISOString()} ERROR ${message}: ${err?.stack ?? err}\n`;
  fs.appendFile(path.join(logsDir, "access.log"), line, () => {});
  console.error(message, err);
}
