/**
 * Jest CJS bridge for Puppeteer's ESM entrypoint.
 * Real Chrome is still launched; only the import interop is adapted.
 */
async function loadPuppeteer() {
  const mod = await import("puppeteer");
  return mod.default ?? mod;
}

async function launch(...args) {
  const puppeteer = await loadPuppeteer();
  return puppeteer.launch(...args);
}

module.exports = {
  __esModule: true,
  default: { launch },
  launch,
};
