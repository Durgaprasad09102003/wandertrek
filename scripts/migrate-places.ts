import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
async function migrate() {
  loadEnvConfig(process.cwd());
  const { default: connect } = await import("../src/lib/mongodb");
  const { default: Place } = await import("../src/models/Place");
  const { identity } = await import("../src/features/places/identity");
  await connect();
  await Place.init();
  const filter = { placeId: { $exists: false }, location: { $type: "string" as const } };
  const legacy = mongoose.connection.collection("places");
  console.log("Legacy records:", await legacy.countDocuments(filter));
  if (!process.argv.includes("--apply")) return;
  for await (const doc of legacy.find(filter)) {
    const ids = await identity(doc.name);
    await legacy.updateOne(
      { _id: doc._id, ...filter },
      {
        $set: {
          ...ids,
          location: { address: doc.location },
          shortDescription: String(doc.description || "").slice(0, 220),
          status: "draft",
          categories: [],
          tags: [],
          viewCount: 0,
          updatedAt: new Date(),
          updatedBy: process.env.ADMIN_USERNAME,
        },
      },
    );
  }
}
migrate()
  .catch(() => {
    console.error("Migration failed. Check database configuration and indexes.");
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
