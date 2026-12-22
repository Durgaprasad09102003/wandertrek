import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { Cleanup } from "@/models/Account";
import { ensure } from "@/lib/auth/mail";
import { cloud } from "@/features/places/providers";
export async function image(file: FormDataEntryValue | null, size: number) {
  ensure(
    file instanceof File &&
      file.size <= 5242880 &&
      ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    "Choose a JPEG, PNG or WebP up to 5 MB.",
  );
  const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 35000000 });
  const info = await input.metadata().catch(() => null);
  ensure(info && "image/" + info.format === file.type, "Invalid image.");
  return input
    .rotate()
    .resize({
      width: size,
      height: size,
      fit: size === 640 ? "cover" : "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();
}
export async function uploadAvatar(file: FormDataEntryValue | null) {
  const data = await image(file, 640);
  const avatarPublicId = "wandertrek/avatars/" + randomUUID();
  const result = await cloud("upload", avatarPublicId, new Blob([new Uint8Array(data)]));
  return { avatarPublicId, avatar: result.secure_url };
}
export async function flush() {
  for (const task of await Cleanup.find().limit(10)) {
    if (!task.publicId.startsWith("wandertrek/avatars/")) continue;
    try {
      const result = await cloud("destroy", task.publicId);
      if (["ok", "not found"].includes(result.result)) await task.deleteOne();
    } catch {
      return;
    }
  }
}
