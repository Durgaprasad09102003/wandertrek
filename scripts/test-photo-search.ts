import assert from "node:assert/strict";
import { suggestions, trackSelection } from "../src/features/places/photo-search";
async function main() {
  const original = globalThis.fetch;
  const download = "https://api.unsplash.com/photos/abc/download?ixid=test";
  let calls = 0;
  process.env.PEXELS_API_KEY = "test-pexels";
  process.env.UNSPLASH_ACCESS_KEY = "test-unsplash";
  globalThis.fetch = async (input, init) => {
    const u = new URL(String(input));
    const auth = new Headers(init?.headers).get("authorization");
    if (u.hostname === "en.wikipedia.org") return Response.json({ query: { pages: [] } });
    if (u.hostname === "api.pexels.com") {
      assert.equal(auth, "test-pexels");
      return Response.json({
        photos: [
          {
            url: "https://www.pexels.com/photo/a",
            photographer: "A",
            photographer_url: "https://www.pexels.com/@a",
            src: { large2x: "https://images.pexels.com/a.jpg" },
          },
        ],
      });
    }
    assert.equal(u.hostname, "api.unsplash.com");
    assert.equal(auth, "Client-ID test-unsplash");
    if (u.pathname === "/search/photos")
      return Response.json({
        results: [
          {
            urls: { regular: "https://images.unsplash.com/a?ixid=test" },
            links: { html: "https://unsplash.com/photos/abc", download_location: download },
            user: { name: "B", links: { html: "https://unsplash.com/@b" } },
          },
        ],
      });
    assert.equal(u.href, download);
    calls++;
    return Response.json({});
  };
  try {
    const result = await suggestions("Manali");
    assert.deepEqual(
      result.photos.map((x) => x.photo.source),
      ["Pexels", "Unsplash"],
    );
    assert.equal(calls, 0);
    assert.match(result.photos[1].photo.creditUrl, /utm_source=wandertrek/);
    assert.equal(result.photos[1].photo.url, "https://images.unsplash.com/a?ixid=test");
    assert.ok(!JSON.stringify(result).includes("test-unsplash"));
    await trackSelection(result.photos[1].download);
    assert.equal(calls, 1);
    await assert.rejects(trackSelection("https://example.org/photos/abc/download"));
    const ok = globalThis.fetch;
    globalThis.fetch = async (input, init) =>
      String(input).includes("api.pexels.com") ? new Response(null, { status: 429 }) : ok(input, init);
    assert.deepEqual(
      (await suggestions("Manali")).photos.map((p) => p.photo.source),
      ["Unsplash"],
    );
    delete process.env.UNSPLASH_ACCESS_KEY;
    delete process.env.PEXELS_API_KEY;
    assert.equal((await suggestions("Manali")).photos.length, 0);
    console.log(
      "Provider authentication, selection tracking, rate-limit fallback and missing-key checks passed",
    );
  } finally {
    globalThis.fetch = original;
  }
}
void main();
