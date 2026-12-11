(() => {
  const root = document.documentElement;
  if (!root.hasAttribute("data-editorial")) return;

  const themeKey = "wta:appearance";
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  let preference = "dark";
  let themeButton;

  function readPreference() {
    try {
      const saved = localStorage.getItem(themeKey);
      return saved === "light" || saved === "dark" || saved === "system" ? saved : "dark";
    } catch {
      return preference;
    }
  }

  function updateTheme() {
    const dark = preference === "system" ? systemTheme.matches : preference === "dark";
    root.dataset.theme = dark ? "dark" : "light";

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = dark ? "#202a38" : "#ffffff";

    if (themeButton) {
      const next = dark ? "日间" : "夜间";
      const label = themeButton.querySelector("span");
      if (label) label.textContent = next;
      themeButton.setAttribute("aria-label", `切换为${next}模式`);
    }
  }

  function restoreTheme() {
    preference = readPreference();
    updateTheme();
  }

  function setupThemeButton() {
    themeButton = document.querySelector(".theme-switch");
    if (!themeButton) return;

    themeButton.addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(themeKey, preference);
      } catch {
        // Keep the theme usable for this document when storage is unavailable.
      }
      updateTheme();
    });
    updateTheme();
    themeButton.hidden = false;
  }

  function setupReading() {
    const toc = document.querySelector(".read-toc");
    const body = document.querySelector(".read-prose");
    if (!toc || !body) return;

    const smallScreen = matchMedia("(max-width: 740px)");
    const syncToc = () => { toc.open = !smallScreen.matches; };
    syncToc();
    smallScreen.addEventListener("change", syncToc);

    toc.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const id = decodeURIComponent(link.hash.slice(1));
      const heading = document.getElementById(id);
      if (!heading || !body.contains(heading)) return;

      if (smallScreen.matches) toc.open = false;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
  }

  function sampleDominantColor(image) {
    const size = 96;
    const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const bins = new Map();
    let dominant;

    for (let offset = 0; offset < data.length; offset += 4) {
      if (data[offset + 3] < 128) continue;
      const red = data[offset];
      const green = data[offset + 1];
      const blue = data[offset + 2];
      const key = (red >> 4) * 256 + (green >> 4) * 16 + (blue >> 4);
      const bin = bins.get(key) ?? { count: 0, red: 0, green: 0, blue: 0 };
      bin.count++;
      bin.red += red;
      bin.green += green;
      bin.blue += blue;
      bins.set(key, bin);
      if (!dominant || bin.count > dominant.count) dominant = bin;
    }

    return dominant
      ? [dominant.red, dominant.green, dominant.blue].map((value) => Math.round(value / dominant.count))
      : null;
  }

  function applyPhotoColors(dominant) {
    const complement = dominant.map((value) => 255 - value);
    const darkest = Math.min(...complement);
    const range = Math.max(...complement) - darkest;
    // Keep the complementary hue on the darker photo surface.
    const night = complement.map((value) => range
      ? Math.round(40 + (value - darkest) / range * Math.min(range, 22))
      : 46);
    const [red, green, blue] = complement.map((value) => {
      const channel = value / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    });
    const luminance = red * .2126 + green * .7152 + blue * .0722;
    const toRgb = (color) => `rgb(${color.join(" ")})`;
    const { style } = document.body;
    style.setProperty("--lower", toRgb(complement));
    style.setProperty("--lower-night", toRgb(night));
    style.setProperty("--lower-ink", luminance > .179 ? "#000" : "#fff");
  }

  function setupPhoto() {
    const cinema = document.querySelector(".cinema");
    if (!cinema) return;

    const screen = cinema.querySelector(".screen");
    const image = screen?.querySelector("#view-photo");
    if (!image) return;

    const photoError = screen.querySelector(".photo-error");
    const caption = screen.querySelector("#caption");
    const frames = cinema.querySelector(".frames");
    const buttons = Array.from(frames?.querySelectorAll("button[data-frame]") ?? []);

    function resetPalette() {
      const { style } = document.body;
      style.removeProperty("--lower");
      style.removeProperty("--lower-night");
      style.removeProperty("--lower-ink");
    }

    function setStatus(status) {
      screen.dataset.photoStatus = status;
      if (photoError) photoError.hidden = status === "ready";
      if (frames) frames.hidden = status !== "ready" || buttons.length === 0;
    }

    function onPhotoLoad() {
      if (!image.naturalWidth) return;
      if (image.classList.contains("is-fallback")) {
        resetPalette();
        setStatus("fallback");
        return;
      }

      resetPalette();
      setStatus("ready");
      try {
        const color = sampleDominantColor(image);
        if (color) applyPhotoColors(color);
      } catch {
        // The photo can still render when the browser disallows pixel reads.
      }
    }

    function onPhotoError() {
      if (image.dataset.fallbackSrc) {
        const fallback = image.dataset.fallbackSrc;
        delete image.dataset.fallbackSrc;
        image.classList.add("is-fallback");
        image.src = fallback;
        return;
      }

      if (!image.complete || image.naturalWidth) return;
      resetPalette();
      setStatus("error");
    }

    for (const button of buttons) {
      button.addEventListener("click", () => {
        screen.dataset.frame = button.dataset.frame;
        if (caption && button.dataset.caption !== undefined) caption.textContent = button.dataset.caption;
        for (const control of buttons) control.setAttribute("aria-pressed", String(control === button));
      });
    }

    image.addEventListener("load", onPhotoLoad);
    image.addEventListener("error", onPhotoError);
    if (image.complete) {
      if (image.naturalWidth) onPhotoLoad();
      else onPhotoError();
    }
  }

  restoreTheme();
  window.addEventListener("storage", (event) => {
    if (event.key === themeKey || event.key === null) restoreTheme();
  });
  window.addEventListener("pageshow", restoreTheme);
  systemTheme.addEventListener("change", () => {
    if (preference === "system") updateTheme();
  });

  function setup() {
    setupThemeButton();
    setupReading();
    setupPhoto();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  } else {
    setup();
  }
})();
