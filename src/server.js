import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import morgan from "morgan";
import { exampleData, exampleOptions } from "./exampleData.js";
import { accessLogStream, logError } from "./logger.js";
import { generateQrBill, InvalidRequestError, ValidationError } from "./qrBillService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(morgan("combined", { stream: accessLogStream }));
app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/example", (req, res) => {
  res.json({ data: exampleData, options: exampleOptions });
});

app.post("/api/qr-bill", async (req, res) => {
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

app.listen(PORT, () => {
  console.log(`Swiss QR Invoice API listening on port ${PORT}`);
});
