import { Workbook } from "exceljs";
import JSZip from "jszip";
import { readFile } from "node:fs/promises";

export async function loadPlacesBook(file: string) {
  const bytes = await readFile(file);
  const book = new Workbook();
  const zip = await JSZip.loadAsync(bytes);
  const xml = await zip.file("xl/workbook.xml")?.async("string");
  if (!xml?.includes("<x:workbook")) {
    await book.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    return book;
  }

  // ExcelJS expects default SpreadsheetML tags and relative table references.
  const namespace = 'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  for (const entry of Object.values(zip.files)) {
    if (entry.dir || !entry.name.startsWith("xl/")) continue;
    if (entry.name.endsWith(".xml")) {
      const source = await entry.async("string");
      if (source.includes(namespace)) {
        zip.file(
          entry.name,
          source
            .replaceAll(namespace, namespace.replace("xmlns:x", "xmlns"))
            .replace(/<(\/?)x:/g, "<$1"),
        );
      }
    } else if (entry.name.endsWith(".rels")) {
      const source = await entry.async("string");
      zip.file(entry.name, source.replaceAll('Target="/xl/tables/', 'Target="../tables/'));
    }
  }
  await book.xlsx.load(await zip.generateAsync({ type: "arraybuffer" }));
  return book;
}
