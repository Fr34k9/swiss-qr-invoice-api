import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { rateLimit } from "express-rate-limit";
import { exampleData, exampleOptions } from "./exampleData.js";
import { accessLogStream, logError } from "./logger.js";
import { generateQrBill, InvalidRequestError, ValidationError } from "./qrBillService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT ?? 3000;

// Coolify/Traefik terminates TLS and proxies to this container over a single hop —
// trust exactly one hop so req.ip and the rate limiter see the real client IP.
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "blob:"],
        objectSrc: ["'self'", "blob:"],
        frameSrc: ["'self'", "blob:"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        baseUri: ["'self'"],
        // Coolify/Traefik terminates TLS in front of this app; forcing upgrade-insecure-requests
        // here only breaks plain-HTTP local/LAN testing without adding real protection.
        upgradeInsecureRequests: null,
      },
    },
  })
);
app.use(morgan("combined", { stream: accessLogStream }));
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

const qrBillLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Rate limit exceeded: this API allows 100 requests per day per IP." },
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/example", (req, res) => {
  res.json({ data: exampleData, options: exampleOptions });
});

app.post("/api/qr-bill", qrBillLimiter, async (req, res) => {
  const format = String(req.query.format ?? "pdf").toLowerCase();
  const { options = {}, ...data } = req.body ?? {};

  try {
    const { buffer, contentType } = await generateQrBill(data, format, options);
    res.set("Content-Type", contentType);
    res.send(buffer);
  } catch (err) {
    if (err instanceof InvalidRequestError || err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    logError("Failed to generate QR bill", err);
    res.status(500).json({ error: "Internal server error while generating the QR bill." });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

const server = app.listen(PORT, () => {
  console.log(`Swiss QR Invoice API listening on port ${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} received: closing server gracefully`);
  server.close(() => {
    console.log("Server closed, no longer accepting connections");
    process.exit(0);
  });
  setTimeout(() => {
    console.error("Graceful shutdown timed out after 10s, forcing exit");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
