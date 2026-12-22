import { spawn } from "node:child_process";
import path from "node:path";
import { InvoiceData } from "@src/types/invoice-data.types";

/**
 * Generate a real PDF by spawning Node outside Jest (Puppeteer ESM-safe).
 * Requires `nx build pdf` so `lib/` is up to date.
 */
export function generatePdf(data: InvoiceData): Promise<Buffer> {
  const script = path.join(__dirname, "render-pdf.cjs");

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];

    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(
            `render-pdf.cjs exited with ${code}: ${Buffer.concat(stderr).toString()}`,
          ),
        );
        return;
      }
      resolve(Buffer.concat(stdout));
    });

    child.stdin.write(JSON.stringify(data));
    child.stdin.end();
  });
}
