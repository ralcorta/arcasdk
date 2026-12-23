/**
 * Child-process entrypoint: InvoiceData JSON on stdin → PDF bytes on stdout.
 * Runs outside Jest so Puppeteer's ESM package loads under Node's native resolver.
 */
const path = require("node:path");

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));

  const {
    InvoicePdfGenerator,
  } = require(path.join(__dirname, "../../../lib/generator/invoice-pdf-generator.js"));

  const generator = new InvoicePdfGenerator({ includeQr: true });
  const pdf = await generator.generate(data);
  process.stdout.write(pdf);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
