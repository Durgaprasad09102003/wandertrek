import { loadPlacesBook } from "./load-places-book";
import { Workbook } from "exceljs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { Destination } from "./fields";

export const adminTab = "Admin destinations";
const folder = "places-excel";
const file = path.join(folder, "Places.xlsx");
type Entry = Pick<Destination, "_id" | "name" | "categories" | "status" | "deletedAt">;

async function version() {
  try {
    const info = await stat(file);
    return [info.ino, info.mtimeMs, info.size].join(":");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw error;
  }
}

async function writeEntry(place: Entry, remove: boolean) {
  const before = await version();
  const book = before ? await loadPlacesBook(file) : new Workbook();
  if (!before) {
    if (remove || place.deletedAt) return;
    await mkdir(folder, { recursive: true });
    book.addWorksheet("Places").addRow(["Place Name", "Category"]);
  }
  let sheet = book.getWorksheet(adminTab);
  if (!sheet) {
    if (remove || place.deletedAt) return;
    sheet = book.addWorksheet(adminTab, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = [
      { header: "Place Name", width: 38 },
      { header: "Category", width: 45 },
      { header: "Status", width: 18 },
      { header: "WanderTrek ID", width: 30, hidden: true },
    ];
    sheet.getRow(1).height = 26;
    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF066653" } };
    });
  }
  if (sheet.getCell("D1").text !== "WanderTrek ID") throw Error("Unexpected worksheet format");
  const id = String(place._id);
  let index = 0;
  sheet.eachRow((row, number) => {
    if (row.getCell(4).text === id) index = number;
  });
  if (remove || place.deletedAt) {
    if (!index) return;
    sheet.spliceRows(index, 1);
  } else {
    const values = [place.name, (place.categories || []).join(", "), place.status, id];
    if (index) sheet.getRow(index).values = values;
    else sheet.addRow(values);
  }
  const temp = path.join(folder, randomUUID() + ".tmp");
  try {
    await book.xlsx.writeFile(temp);
    if (before !== (await version())) throw Error("Workbook changed during save");
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}

let pending = Promise.resolve();
export function syncExcel(place: Entry, remove = false) {
  if (
    process.env.NODE_ENV === "production" ||
    ("slug" in place && String(place.slug).startsWith("sheet-"))
  )
    return null;
  const task = pending.then(() => writeEntry(place, remove));
  pending = task.catch(() => {});
  return task.then(
    () => true,
    (error) => {
      console.error("Places.xlsx sync failed", error);
      return false;
    },
  );
}
