// Saves an element (the certificate) as a one-page PDF file, with no extra libraries:
// the element is drawn to an image through an SVG <foreignObject>, then wrapped in a minimal PDF.

const toDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

async function fetchAsDataUrl(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}`);
  return toDataUrl(await response.blob());
}

// The page font (Cairo) must be embedded, because an SVG image cannot load outside files.
async function embeddedFontCss() {
  const blocks = [];
  for (const sheet of [...document.styleSheets]) {
    let text = "";
    try {
      text = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
    } catch {
      if (!sheet.href) continue;
      try {
        text = await (await fetch(sheet.href)).text();
      } catch {
        continue;
      }
    }
    for (const block of text.match(/@font-face\s*{[^}]*}/g) || []) {
      if (!/Cairo/i.test(block)) continue;
      let inlined = block;
      for (const [, raw] of block.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
        if (raw.startsWith("data:")) continue;
        try {
          const absolute = new URL(raw, sheet.href || location.href).href;
          inlined = inlined.split(raw).join(await fetchAsDataUrl(absolute));
        } catch {
          // Keep going: the text then falls back to another Arabic font.
        }
      }
      blocks.push(inlined);
    }
  }
  return blocks.join("\n");
}

// Copies every computed style onto the clone so it looks the same without the page's CSS.
function copyStyles(source, target) {
  const computed = getComputedStyle(source);
  for (const property of computed) {
    target.style.setProperty(property, computed.getPropertyValue(property), computed.getPropertyPriority(property));
  }
  [...source.children].forEach((child, index) => copyStyles(child, target.children[index]));
}

async function elementToJpeg(element, scale = 2) {
  const { width, height } = element.getBoundingClientRect();
  const clone = element.cloneNode(true);
  copyStyles(element, clone);
  clone.style.margin = "0";
  clone.style.boxShadow = "none";

  for (const image of clone.querySelectorAll("img")) {
    try {
      image.src = await fetchAsDataUrl(image.src);
    } catch {
      image.remove();
    }
  }

  const fontCss = await embeddedFontCss();
  const html = new XMLSerializer().serializeToString(clone);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<foreignObject x="0" y="0" width="100%" height="100%">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" dir="rtl"><style>${fontCss}</style>${html.replace(
      / xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/,
      "",
    )}</div></foreignObject></svg>`;

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  // Give the embedded font a moment to be applied before drawing.
  await new Promise((resolve) => setTimeout(resolve, 150));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
  const binary = atob(dataUrl.split(",")[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return { bytes, width: canvas.width, height: canvas.height };
}

// A single A4 page (portrait or landscape to suit the image) holding the JPEG, centred.
function jpegToPdf({ bytes, width, height }) {
  const landscape = width > height;
  const pageWidth = landscape ? 842 : 595;
  const pageHeight = landscape ? 595 : 842;
  const margin = 24;
  const fit = Math.min((pageWidth - margin * 2) / width, (pageHeight - margin * 2) / height);
  const drawWidth = (width * fit).toFixed(2);
  const drawHeight = (height * fit).toFixed(2);
  const x = ((pageWidth - width * fit) / 2).toFixed(2);
  const y = ((pageHeight - height * fit) / 2).toFixed(2);
  const content = `q ${drawWidth} 0 0 ${drawHeight} ${x} ${y} cm /Im0 Do Q`;

  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  const push = (chunk) => {
    const data = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    parts.push(data);
    length += data.length;
  };
  const object = (number, body, stream) => {
    offsets[number] = length;
    push(`${number} 0 obj\n${body}\n`);
    if (stream) {
      push("stream\n");
      push(stream);
      push("\nendstream\n");
    }
    push("endobj\n");
  };

  push("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
      "/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
  );
  object(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB ` +
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`,
    bytes,
  );
  object(5, `<< /Length ${content.length} >>`, encoder.encode(content));

  const xrefStart = length;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let number = 1; number <= 5; number += 1) xref += `${String(offsets[number]).padStart(10, "0")} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  return new Blob(parts, { type: "application/pdf" });
}

export async function downloadElementAsPdf(element, fileName) {
  const pdf = jpegToPdf(await elementToJpeg(element));
  const url = URL.createObjectURL(pdf);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
