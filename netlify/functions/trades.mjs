import { getStore } from "@netlify/blobs";

const tradesStore = () => getStore("goldzilla-trades");
const imagesStore = () => getStore("goldzilla-images");

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const cleanId = (v) => String(v || "").replace(/[^a-zA-Z0-9_-]/g, "");

async function listTrades() {
  const store = tradesStore();
  const { blobs } = await store.list({ directories: false });
  const rows = [];
  for (const b of blobs) {
    if (!b.key.startsWith("trade-")) continue;
    const value = await store.get(b.key, { type: "json" });
    if (value) rows.push(value);
  }
  return rows;
}

export default async (req) => {
  try {
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    // /api/trades
    // /api/trades/:id
    // /api/trades/:id/image
    const id = cleanId(parts[2]);
    const imageRoute = parts[3] === "image";

    if (req.method === "GET" && !id) {
      return json(await listTrades());
    }

    if (req.method === "GET" && id && imageRoute) {
      const images = imagesStore();
      const blob = await images.get(`image-${id}`, { type: "blob" });
      if (!blob) return new Response("Image not found", { status: 404 });
      return new Response(blob, {
        headers: {
          "content-type": blob.type || "image/jpeg",
          "cache-control": "public, max-age=60",
        },
      });
    }

    if (req.method === "POST" && !id) {
      const form = await req.formData();
      const newId = crypto.randomUUID();
      const image = form.get("image");
      const trade = {
        id: newId,
        date: String(form.get("date") || ""),
        session: String(form.get("session") || "London"),
        result: String(form.get("result") || "WIN"),
        rr: Number(form.get("rr") || 2),
        pips: Number(form.get("pips") || 0),
        notes: String(form.get("notes") || ""),
        hasImage: image instanceof File && image.size > 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (trade.hasImage) {
        if (image.size > 5 * 1024 * 1024) return json({ error: "Image too large (max 5MB)" }, 413);
        await imagesStore().set(`image-${newId}`, image, {
          metadata: { type: image.type || "image/jpeg", date: trade.date },
        });
      }
      await tradesStore().setJSON(`trade-${newId}`, trade);
      return json(trade, 201);
    }

    if (req.method === "PUT" && id && !imageRoute) {
      const store = tradesStore();
      const old = await store.get(`trade-${id}`, { type: "json" });
      if (!old) return json({ error: "Trade not found" }, 404);
      const form = await req.formData();
      const image = form.get("image");
      const hasNewImage = image instanceof File && image.size > 0;
      const trade = {
        ...old,
        date: String(form.get("date") || old.date),
        session: String(form.get("session") || old.session),
        result: String(form.get("result") || old.result),
        rr: Number(form.get("rr") || old.rr || 2),
        pips: Number(form.get("pips") || 0),
        notes: String(form.get("notes") || ""),
        hasImage: hasNewImage ? true : Boolean(old.hasImage),
        updatedAt: new Date().toISOString(),
      };
      if (hasNewImage) {
        if (image.size > 5 * 1024 * 1024) return json({ error: "Image too large (max 5MB)" }, 413);
        await imagesStore().set(`image-${id}`, image, {
          metadata: { type: image.type || "image/jpeg", date: trade.date },
        });
      }
      await store.setJSON(`trade-${id}`, trade);
      return json(trade);
    }

    if (req.method === "DELETE" && id && !imageRoute) {
      await Promise.all([
        tradesStore().delete(`trade-${id}`),
        imagesStore().delete(`image-${id}`),
      ]);
      return json({ ok: true });
    }

    return json({ error: "Not found" }, 404);
  } catch (err) {
    console.error(err);
    return json({ error: err?.message || "Server error" }, 500);
  }
};

export const config = { path: "/api/trades/*" };
