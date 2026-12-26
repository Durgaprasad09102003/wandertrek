import { exportPlaces } from "../src/features/places/export-places";
import JSZip from "jszip";
import { readFile, writeFile } from "node:fs/promises";
import { syncExcel } from "../src/features/places/excel-sync";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { Workbook } from "exceljs";
import { search, byId, categoryList, published } from "../src/features/places/query";
import Place from "../src/models/Place";
import assert from "node:assert/strict";
import { mkdtemp, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
async function main() {
  const db = await MongoMemoryServer.create({ binary: { version: "8.3.16" } });
  try {
    process.env.MONGODB_URI = db.getUri();
    await mongoose.connect(db.getUri());
    await Place.create({ name: "City", slug: "city", categories: ["Cities"], status: "published" });
    const folder = await mkdtemp(join(tmpdir(), "wt-sheet-"));
    process.chdir(folder);
    await mkdir("places-excel");
    const b = new Workbook(),
      s = b.addWorksheet("Places");
    s.addRow(["Place Name", "Category"]);
    for (let i = 1; i <= 12; i++) s.addRow(["Place " + i, i <= 7 ? "Hills" : "Beaches"]);
    s.addRow(["Place 1", "Lakes"]);
    s.addRow(["City", "Cities"]);
    const file = "places-excel/test.xlsx";
    await b.xlsx.writeFile(file);
    const zip = await JSZip.loadAsync(await readFile(file));
    const xml = await zip.file("xl/workbook.xml")!.async("string");
    zip.file(
      "xl/workbook.xml",
      xml.replace('xmlns="', 'xmlns:x="').replace(/<(\/?)([A-Za-z])/g, "<$1x:$2"),
    );
    await writeFile(file, await zip.generateAsync({ type: "nodebuffer" }));
    const entry = {
      _id: "test-id",
      name: "Manali",
      categories: ["Hills"],
      status: "draft" as const,
    };
    assert(await syncExcel(entry));
    assert(await syncExcel({ ...entry, status: "published", categories: ["Hills", "Nature"] }));
    const check = new Workbook();
    await check.xlsx.readFile("places-excel/Places.xlsx");
    const tab = check.getWorksheet("Admin destinations")!;
    assert.equal(tab.rowCount, 2);
    assert.equal(tab.getCell("B2").text, "Hills, Nature");
    assert.equal(tab.getCell("C2").text, "published");
    tab.addRow(["Manual hills", "Hills", "Published"]);
    tab.addRow(["Manual lake", "Lakes"]);
    tab.addRow(["Private place", "Hills", "draft"]);
    tab.addRow(["Hidden place", "Hills", "unpublished"]);
    await check.xlsx.writeFile("places-excel/Places.xlsx");
    const get = (page: number, category = "") =>
      search(new URLSearchParams({ limit: "5", page: String(page), category }));
    assert((await categoryList()).includes("Hills"));
    for (const [category, counts] of [
      ["", [5, 5, 5]],
      ["Hills", [5, 3]],
      ["Lakes", [2]],
    ] as const) {
      const names: string[] = [];
      for (const [i, count] of counts.entries()) {
        const result = await get(i + 1, category);
        assert.equal(result.items.length, count);
        assert.equal(
          result.total,
          counts.reduce<number>((sum, n) => sum + n, 0),
        );
        names.push(...result.items.map((x) => x.name));
      }
      console.log(category || "All", names);
      assert.equal(new Set(names).size, names.length);
    }
    assert(await syncExcel(entry, true));
    const after = new Workbook();
    await after.xlsx.readFile("places-excel/Places.xlsx");
    assert.equal(after.getWorksheet("Admin destinations")!.rowCount, 5);
    const first = (await get(1)).items[0];
    assert.equal((await published(first.slug))?.name, "Manual hills");
    assert.equal(await Place.countDocuments(), 1);
    const authPath = require.resolve("../src/lib/auth/access");
    require.cache[authPath] = {
      exports: { requireAdmin: async () => "test-admin" },
      loaded: true,
    } as NodeModule;
    const admin = await search(new URLSearchParams({ q: first.name }), true);
    assert.equal(admin.total, 1);
    assert.equal((await byId(first._id)).name, first.name);
    const { change } = await import("../src/features/places/manage");
    await change(first._id, "edit", { name: "Renamed hills", categories: ["Mountains"] });
    assert.equal((await published(first.slug))?.name, "Renamed hills");
    assert.equal((await get(1)).total, 15);
    const response = await exportPlaces();
    const exported = new Workbook();
    await exported.xlsx.load(await response.arrayBuffer());
    assert.equal(exported.worksheets[0].rowCount, 16);
    await change(first._id, "delete");
    assert.equal(await published(first.slug), null);
    assert.equal((await get(1)).total, 14);
    const trash = await search(new URLSearchParams({ status: "trash" }), true);
    assert.equal(trash.total, 1);
    await change(trash.items[0]._id, "restore");
    assert.equal(await published(first.slug), null);
    await change(first._id, "publish");
    assert.equal((await published(first.slug))?.name, "Renamed hills");
    await change(first._id, "delete");
    await change(first._id, "purge");
    assert.equal(await published(first.slug), null);
    assert.equal((await get(1)).total, 14);
    console.log("Admin edit, export, trash, restore, publish and purge passed");
  } finally {
    await mongoose.disconnect();
    await db.stop();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
