/**
 * Child-process entrypoint: PDF bytes on stdin → JSON appearance on stdout.
 */
const { PDFParse } = require("pdf-parse");

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const pdf = Buffer.concat(chunks);

  const parser = new PDFParse({ data: pdf });
  try {
    const textResult = await parser.getText();
    const screenshot = await parser.getScreenshot({
      scale: 2,
      imageBuffer: true,
      imageDataUrl: false,
      partial: [1],
    });
    const page = screenshot.pages[0];
    if (!page?.data) {
      throw new Error("PDF screenshot did not return page image data");
    }

    const text = String(textResult.text || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\r\n/g, "\n")
      .trim();

    process.stdout.write(
      JSON.stringify({
        text,
        pageCount: textResult.total || screenshot.pages.length || 1,
        screenshot: {
          width: page.width,
          height: page.height,
          dataBase64: Buffer.from(page.data).toString("base64"),
        },
      }),
    );
  } finally {
    await parser.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
