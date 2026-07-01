import PDFDocument from "pdfkit";
import sharp from "sharp";
import { ValidationError } from "swissqrbill/errors";
import { SwissQRBill as PdfQrBill } from "swissqrbill/pdf";
import { SwissQRBill as SvgQrBill } from "swissqrbill/svg";

export { ValidationError };

const VALID_FORMATS = ["pdf", "svg", "png"];
const DEFAULT_PNG_DENSITY = 144;

export class InvalidRequestError extends Error {}

function pickQrBillOptions(options = {}, { allowCustomFont }) {
  const qrBillOptions = {};

  if (options.language !== undefined) qrBillOptions.language = options.language;
  if (options.outlines !== undefined) qrBillOptions.outlines = options.outlines;
  if (options.scissors !== undefined) qrBillOptions.scissors = options.scissors;

  if (options.fontName !== undefined) {
    if (!allowCustomFont && options.fontName !== "Helvetica") {
      throw new InvalidRequestError(
        `fontName "${options.fontName}" requires the font to be registered in the PDFKit document, ` +
          `which this hosted API does not support. Only "Helvetica" is supported for the pdf format. ` +
          `svg and png formats support any of: Arial, Frutiger, Helvetica, Liberation Sans.`
      );
    }
    qrBillOptions.fontName = options.fontName;
  }

  return qrBillOptions;
}

function generatePdfBuffer(data, options) {
  return new Promise((resolve, reject) => {
    try {
      const qrBillOptions = pickQrBillOptions(options, { allowCustomFont: false });
      if (options.separate !== undefined) qrBillOptions.separate = options.separate;

      const qrBill = new PdfQrBill(data, qrBillOptions);
      const pdf = new PDFDocument({ autoFirstPage: false, size: "A4" });
      const chunks = [];

      pdf.on("data", (chunk) => chunks.push(chunk));
      pdf.on("end", () => resolve(Buffer.concat(chunks)));
      pdf.on("error", reject);

      qrBill.attachTo(pdf);
      pdf.end();
    } catch (err) {
      reject(err);
    }
  });
}

function generateSvgString(data, options) {
  const qrBillOptions = pickQrBillOptions(options, { allowCustomFont: true });
  const svg = new SvgQrBill(data, qrBillOptions);
  return svg.toString();
}

async function generatePngBuffer(data, options) {
  const svgString = generateSvgString(data, options);
  const density = options.pngDensity ?? DEFAULT_PNG_DENSITY;
  return sharp(Buffer.from(svgString), { density }).png().toBuffer();
}

/**
 * Generates a Swiss QR bill in the requested format.
 * @param {object} data - swissqrbill Data object (creditor, debtor, currency, amount, reference, ...).
 * @param {"pdf"|"svg"|"png"} format
 * @param {object} options - QRBillOptions plus pngDensity (png only) and separate (pdf only).
 * @returns {Promise<{buffer: Buffer, contentType: string}>}
 */
export async function generateQrBill(data, format, options = {}) {
  if (!VALID_FORMATS.includes(format)) {
    throw new InvalidRequestError(`Invalid format "${format}". Must be one of: ${VALID_FORMATS.join(", ")}.`);
  }
  if (!data || typeof data !== "object" || !data.creditor) {
    throw new InvalidRequestError("Request body must include at least a \"creditor\" object.");
  }

  if (format === "pdf") {
    const buffer = await generatePdfBuffer(data, options);
    return { buffer, contentType: "application/pdf" };
  }

  if (format === "svg") {
    const buffer = Buffer.from(generateSvgString(data, options), "utf-8");
    return { buffer, contentType: "image/svg+xml" };
  }

  const buffer = await generatePngBuffer(data, options);
  return { buffer, contentType: "image/png" };
}
