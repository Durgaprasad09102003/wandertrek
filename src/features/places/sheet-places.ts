import { loadPlacesBook } from "./load-places-book";
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { categories, type Destination } from "./fields";
import { slugBase } from "./identity";

const folder = "places-excel";
let cached: { signature: string; result: Promise<Destination[]> } | undefined;

async function readFiles(files: string[]) {
  const names = new Map<string, Destination>();
  const labels = new Map(categories.map((c) => [c.toLowerCase(), c]));
  for (const file of files) {
    const book = await loadPlacesBook(path.join(folder, file)).catch((error) => {
      console.error("Unable to read workbook", file, error);
      return null;
    });
    if (!book) continue;
    for (const sheet of book.worksheets) {
      if (sheet.state !== "visible") continue;
      const hasIds = sheet.getCell("D1").text.trim().toLowerCase() === "wandertrek id";
      const hasStatus = sheet.getCell("C1").text.trim().toLowerCase() === "status";
      sheet.eachRow((row, index) => {
        // Only rows with an app ID are mirrored from MongoDB. Manual rows can share this tab.
        if (hasIds && row.getCell(4).text.trim()) return;
        const status = hasStatus ? row.getCell(3).text.trim().toLowerCase() : "";
        if (status && status !== "published") return;
        const name = row.getCell(1).text.trim().replace(/\s+/g, " ");
        if (
          !name ||
          name.length > 150 ||
          (index === 1 && /^(place(s)?( name)?|name|destination( name)?)$/i.test(name))
        )
          return;
        const key = name.toLowerCase();
        let item = names.get(key);
        if (!item) {
          const slug =
            "sheet-" +
            slugBase(name) +
            "-" +
            createHash("sha256").update(key).digest("hex").slice(0, 12);
          const date = book.modified?.toISOString() || new Date(0).toISOString();
          item = {
            _id: slug,
            placeId: "XLS-" + slug.slice(-12),
            slug,
            name,
            categories: [],
            status: "published",
            autoVideos: true,
            createdAt: date,
            updatedAt: date,
            viewCount: 0,
            gallery: [],
            location: {
              ...(sheet.getCell("D1").text.startsWith("Country")
                ? { country: row.getCell(4).text.trim() }
                : {}),
              ...(sheet.getCell("E1").text.startsWith("Continent")
                ? { continent: row.getCell(5).text.trim() }
                : {}),
            },
          } as unknown as Destination;
          names.set(key, item);
        }
        for (const raw of row.getCell(2).text.split(/[,;|]/)) {
          const label = raw.trim();
          if (!label || label.length > 80 || /^all places$/i.test(label)) continue;
          const id = label.toLowerCase();
          if (!labels.has(id)) labels.set(id, label);
          const category = labels.get(id)!;
          if (!item.categories.includes(category)) item.categories.push(category);
        }
      });
    }
  }
  return [...names.values()];
}

export async function sheetPlaces(): Promise<Destination[]> {
  try {
    const files = (await readdir(folder))
      .filter((f) => !f.startsWith("~$") && /\.xlsx$/i.test(f))
      .sort();
    if (!files.length) return [];
    const signature = JSON.stringify(
      await Promise.all(
        files.map(async (file) => {
          const info = await stat(path.join(folder, file));
          return [file, info.mtimeMs, info.size];
        }),
      ),
    );
    if (signature !== cached?.signature) cached = { signature, result: readFiles(files) };
    return await cached.result;
  } catch (error) {
    cached = undefined;
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      console.error("Cannot read places-excel workbook", error);
    return [];
  }
}
