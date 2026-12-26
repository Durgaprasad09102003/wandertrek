import { Workbook } from "exceljs";
import Place from "@/models/Place";
import { unmanagedRows } from "./query";

export async function exportPlaces() {
  const book = new Workbook();
  const tab = book.addWorksheet("Destinations", { views: [{ state: "frozen", ySplit: 1 }] });
  tab.columns = [
    { header: "Place Name", width: 38 },
    { header: "Category", width: 68 },
    { header: "Status", width: 18 },
    { header: "Country / Territory", width: 28 },
    { header: "Continent / Region", width: 24 },
  ];
  tab.getRow(1).font = { bold: true };
  const [sheet, saved] = await Promise.all([
    unmanagedRows(),
    Place.find({ deletedAt: null }, "name categories status location").lean(),
  ]);
  for (const p of [...sheet, ...saved]) {
    tab.addRow([
      p.name,
      p.categories?.join(", "),
      p.status,
      p.location?.country,
      p.location?.continent,
    ]);
  }
  tab.autoFilter = "A1:E1";
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="WanderTrek-destinations.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
