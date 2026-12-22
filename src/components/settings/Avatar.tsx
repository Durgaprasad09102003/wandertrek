"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { request, type Props } from "./shared";
export default function Avatar({ user, run }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    image = useRef<ImageBitmap | null>(null);
  const [editing, edit] = useState(false);
  const [scale, setScale] = useState(1),
    [x, setX] = useState(50),
    [y, setY] = useState(50);
  function draw(z: number, left: number, top: number) {
    const c = canvas.current,
      img = image.current;
    if (!img || !c) return;
    const side = Math.min(img.width, img.height) / z;
    c.getContext("2d")?.drawImage(
      img,
      ((img.width - side) * left) / 100,
      ((img.height - side) * top) / 100,
      side,
      side,
      0,
      0,
      c.width,
      c.height,
    );
  }
  function close() {
    image.current?.close();
    image.current = null;
    edit(false);
  }
  return (
    <div className="panel">
      <div className="flex flex-wrap items-center gap-5">
        {user.avatar ? (
          <Image
            src={user.avatar}
            width={88}
            height={88}
            unoptimized
            className="size-22 rounded-full object-cover"
            alt="Profile picture"
          />
        ) : (
          <span className="grid size-22 place-items-center rounded-full bg-emerald-800 text-2xl font-bold text-white">
            {user.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")
              .toUpperCase()}
          </span>
        )}
        <div>
          <h3>{user.name}</h3>
          <p className="muted">JPEG, PNG or WebP · up to 5 MB</p>
          <div className="bar !mt-2">
            <label className="pill cursor-pointer focus-within:ring-2">
              {user.avatar ? "Change photo" : "Upload photo"}
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/webp,image/png"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  void run(async () => {
                    if (f.size > 5242880 || !["image/webp", "image/png", "image/jpeg"].includes(f.type))
                      throw Error("Choose a supported image up to 5 MB.");
                    close();
                    image.current = await createImageBitmap(f);
                    setScale(1);
                    setX(50);
                    setY(50);
                    edit(true);
                    draw(1, 50, 50);
                  });
                }}
              />
            </label>
            {user.avatar && (
              <button
                className="pill danger"
                onClick={() => run(() => request("avatar", undefined, "DELETE"), "Photo removed", true)}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
      <div hidden={!editing}>
        <canvas className="mx-auto my-5 w-52 rounded-full" width={640} height={640} ref={canvas} />
        <div className="gridform">
          {["Zoom", "Horizontal", "Vertical"].map((label, i) => (
            <label key={label}>
              {label}
              <input
                type="range"
                step={i ? 1 : 0.05}
                min={i ? 0 : 1}
                max={i ? 100 : 4}
                value={[scale, x, y][i]}
                onChange={(e) => {
                  const n = +e.target.value;
                  [setScale, setX, setY][i](n);
                  draw(i === 0 ? n : scale, i === 1 ? n : x, i === 2 ? n : y);
                }}
              />
            </label>
          ))}
        </div>
        <div className="bar">
          <button
            className="pill primary"
            onClick={() =>
              run(
                async () => {
                  const blob = await new Promise<Blob | null>((resolve) =>
                    canvas.current!.toBlob(resolve, "image/webp"),
                  );
                  if (!blob) throw Error("Unable to crop image");
                  const body = new FormData();
                  body.set("file", blob, "avatar.webp");
                  await request("avatar", body);
                  close();
                },
                "Profile photo saved",
                true,
              )
            }
          >
            Save crop
          </button>
          <button className="pill" onClick={close}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
