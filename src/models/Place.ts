import { Schema, model, models, type Model } from "mongoose";
import { groups, flat, type Destination } from "@/features/places/fields";
const schema = new Schema(
  {
    placeId: { type: String, unique: true, sparse: true },
    slug: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, index: true },
    categories: { type: [String], index: true },
    tags: [String],
    status: { type: String, enum: ["draft", "published", "unpublished"], default: "draft" },
    createdBy: String,
    updatedBy: String,
    deletedAt: Date,
    viewCount: { type: Number, default: 0 },
    amount: Number,
    point: {
      type: new Schema(
        { type: { type: String, enum: ["Point"] }, coordinates: [Number] },
        { _id: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);
for (const g of groups) {
  const fields = Object.fromEntries(
    g.fields
      .filter(
        (f) =>
          (!["list"].includes(f.type) && f.key !== "name") ||
          (f.key === "name" && !flat.includes(g.key)),
      )
      .map((f) => [f.key, f.type === "flag" ? Boolean : String]),
  );
  if (flat.includes(g.key)) schema.add(fields);
  else {
    const child = new Schema(fields, { _id: false });
    schema.add({ [g.key]: g.repeat ? [child] : child });
  }
}
schema.index({ point: "2dsphere" });
schema.index({ status: 1, deletedAt: 1, createdAt: -1 });
schema.index({ "location.country": 1, "location.state": 1 });
schema.index({ "location.state": 1 });
schema.index({ viewCount: -1 });
const Place: Model<Destination> = models.Place || model("Place", schema);
export default Place;
export const Counter =
  models.PlaceCounter || model("PlaceCounter", new Schema({ _id: String, value: Number }));
export const Category =
  models.PlaceCategory || model("PlaceCategory", new Schema({ name: { type: String, unique: true } }));

export const RemovedSheetPlace = models.RemovedSheetPlace || model("RemovedSheetPlace", new Schema({ _id: String }));
