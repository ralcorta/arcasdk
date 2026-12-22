import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type PdfAppearance = {
  text: string;
  pageCount: number;
  screenshot: {
    width: number;
    height: number;
    data: Buffer;
  };
};

function runStdinScript(scriptName: string, input: Buffer): Promise<Buffer> {
  const script = path.join(__dirname, scriptName);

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
            `${scriptName} exited with ${code}: ${Buffer.concat(stderr).toString()}`,
          ),
        );
        return;
      }
      resolve(Buffer.concat(stdout));
    });

    child.stdin.write(input);
    child.stdin.end();
  });
}

/**
 * Extract visible text and a PNG screenshot of the first page from a generated PDF.
 * Inspection runs in a child process to avoid Jest ESM/worker limits with pdf-parse.
 */
export async function inspectPdfAppearance(
  pdf: Buffer,
  options?: { artifactName?: string },
): Promise<PdfAppearance> {
  const raw = await runStdinScript("inspect-pdf.cjs", pdf);
  const parsed = JSON.parse(raw.toString("utf8")) as {
    text: string;
    pageCount: number;
    screenshot: { width: number; height: number; dataBase64: string };
  };

  const appearance: PdfAppearance = {
    text: parsed.text,
    pageCount: parsed.pageCount,
    screenshot: {
      width: parsed.screenshot.width,
      height: parsed.screenshot.height,
      data: Buffer.from(parsed.screenshot.dataBase64, "base64"),
    },
  };

  if (process.env.VISUAL_PDF_ARTIFACTS === "1" && options?.artifactName) {
    const dir = path.join(__dirname, "..", "artifacts");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `${options.artifactName}.pdf`), pdf);
    await writeFile(
      path.join(dir, `${options.artifactName}.png`),
      appearance.screenshot.data,
    );
    await writeFile(
      path.join(dir, `${options.artifactName}.txt`),
      appearance.text,
    );
  }

  return appearance;
}

/** A4 portrait at scale 2 is roughly 1190 x 1684 CSS pixels. */
export function expectA4PortraitScreenshot(shot: {
  width: number;
  height: number;
  data: Buffer;
}): void {
  expect(shot.data.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );
  expect(shot.width).toBeGreaterThan(1000);
  expect(shot.height).toBeGreaterThan(1400);
  expect(shot.height / shot.width).toBeGreaterThan(1.3);
  expect(shot.height / shot.width).toBeLessThan(1.5);
  expect(shot.data.length).toBeGreaterThan(20_000);
}
