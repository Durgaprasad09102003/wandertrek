import { useState } from "react";
import type { Kit } from "./registry";
import { download, field } from "./shared";
export function QR({ value }: { value: string }) {
  const [src, set] = useState(""),
    [svg, vector] = useState(""),
    [error, show] = useState("");
  async function generate() {
    try {
      const qr = await import("qrcode");
      set(await qr.toDataURL(value, { width: 360 }));
      vector(await qr.toString(value, { type: "svg" }));
      show("");
    } catch {
      show("Use shorter text.");
    }
  }
  return (
    <>
      <button disabled={!value} onClick={generate}>
        Generate QR
      </button>
      {error}
      {src && (
        <div className="tk-row">
          <div
            role="img"
            aria-label="QR preview"
            style={{
              width: 280,
              aspectRatio: 1,
              background: "url(" + src + ") center / contain no-repeat",
            }}
          />
          <a download="trekkit.png" href={src}>
            PNG
          </a>
          <button onClick={() => download("trekkit.svg", svg, "image/svg+xml")}>
            SVG
          </button>
        </div>
      )}
    </>
  );
}
export default function Files(k: Kit) {
  const f = field(k),
    { v } = k,
    [files, load] = useState<File[]>([]),
    [status, show] = useState("");
  async function merge() {
    try {
      show("Preparing…");
      const { PDFDocument, degrees } = await import("pdf-lib"),
        out = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        if (file.type === "application/pdf") {
          const source = await PDFDocument.load(bytes);
          const indexes = v.pages
            ? v.pages.split(",").map((x) => Number(x.trim()) - 1)
            : source.getPageIndices();
          if (
            indexes.length > 300 ||
            indexes.some(
              (x) =>
                !Number.isInteger(x) || x < 0 || x >= source.getPageCount(),
            )
          )
            throw Error();
          for (const page of await out.copyPages(source, indexes)) {
            page.setRotation(
              degrees(page.getRotation().angle + Number(v.rotate || 0)),
            );
            out.addPage(page);
          }
        } else {
          const img =
            file.type === "image/png"
              ? await out.embedPng(bytes)
              : await out.embedJpg(bytes);
          const { width, height } = img.scaleToFit(595, 842),
            page = out.addPage([width, height]);
          page.drawImage(img, { width, height });
          page.setRotation(degrees(Number(v.rotate || 0)));
        }
        if (out.getPageCount() > 500) throw Error();
      }
      download(
        "journey.pdf",
        new Uint8Array(await out.save()).buffer,
        "application/pdf",
      );
      show("Ready");
    } catch {
      show(
        "Check page numbers and files. Use unencrypted PDFs or valid JPG/PNG images.",
      );
    }
  }
  return (
    <>
      <h3>PDF workshop</h3>
      <p>Files stay on this device. Choose up to 20 files, 25 MB combined.</p>
      <input
        aria-label="PDF or images"
        type="file"
        multiple
        accept="application/pdf,image/png,image/jpeg"
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          if (
            list.length > 20 ||
            list.reduce((s, x) => s + x.size, 0) > 25000000 ||
            list.some(
              (x) =>
                !["application/pdf", "image/png", "image/jpeg"].includes(
                  x.type,
                ),
            )
          ) {
            load([]);
            show("Use PDF, JPG or PNG within the size limit.");
            return;
          }
          load(list);
          show("");
        }}
      />
      {files.map((x, i) => (
        <div className="tk-row" key={i}>
          {x.name}
          <button
            disabled={!i}
            onClick={() => {
              const next = files.slice();
              next.splice(i - 1, 0, ...next.splice(i, 1));
              load(next);
            }}
          >
            Move up
          </button>
          <button onClick={() => load(files.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      {f("pages", "Pages from each PDF, e.g. 1,3 (blank for all)")}
      {f("rotate", "Rotate clockwise", ["0", "90", "180", "270"])}
      <button
        className="primary"
        disabled={!files.length || status === "Preparing…"}
        onClick={merge}
      >
        Create PDF
      </button>
      {status}
      <p>
        Use PDF in the budget, expense, itinerary and packing tools to export a
        report.
      </p>
      <h3>QR maker</h3>
      {f("value", "Text, website, itinerary or map link", "textarea")}
      <QR key={v.value} value={v.value || ""} />
    </>
  );
}
