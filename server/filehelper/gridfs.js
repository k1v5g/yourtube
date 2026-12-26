import fs from "fs";
import mongoose from "mongoose";
import video from "../Modals/video.js";

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "videos" });

export const savetogridfs = (file) =>
  new Promise((resolve, reject) => {
    const out = bucket().openUploadStream(file.originalname, { contentType: file.mimetype });
    fs.createReadStream(file.path)
      .on("error", reject)
      .pipe(out)
      .on("error", reject)
      .on("finish", () => resolve(out.id));
  });

const cache = new Map();
const pending = new Map();
let cachedsize = 0;
const MAX_FILE = 20 * 1024 * 1024;
const MAX_TOTAL = 100 * 1024 * 1024;

const getcached = async (id) => {
  const hit = cache.get(id);
  if (hit) {
    cache.delete(id);
    cache.set(id, hit);
    return hit;
  }
  if (!pending.has(id)) {
    pending.set(
      id,
      (async () => {
        const _id = new mongoose.Types.ObjectId(id);
        const [doc] = await bucket().find({ _id }).toArray();
        if (!doc || doc.length > MAX_FILE) return null;
        const chunks = [];
        for await (const chunk of bucket().openDownloadStream(_id)) chunks.push(chunk);
        const data = Buffer.concat(chunks);
        cache.set(id, data);
        cachedsize += data.length;
        while (cachedsize > MAX_TOTAL) {
          const oldest = cache.keys().next().value;
          cachedsize -= cache.get(oldest).length;
          cache.delete(oldest);
        }
        return data;
      })().finally(() => pending.delete(id))
    );
  }
  return pending.get(id);
};

export const warmup = async () => {
  try {
    const list = await video.find({ filepath: /^video\/file\// }).sort({ createdAt: -1 }).limit(30);
    for (const item of list) {
      if (cachedsize > MAX_TOTAL * 0.8) break;
      await getcached(item.filepath.split("/").pop()).catch(() => {});
    }
    console.log(`warmed ${cache.size} videos`);
  } catch (error) {
    console.error(" warmup error:", error.message);
  }
};

export const sendfile = async (req, res, id, filename) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return res.sendStatus(404);
  const _id = new mongoose.Types.ObjectId(id);
  const data = await getcached(id).catch(() => null);
  let size;
  if (data) size = data.length;
  else {
    const [doc] = await bucket().find({ _id }).toArray();
    if (!doc) return res.sendStatus(404);
    size = doc.length;
  }
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  let start = 0;
  let end = size - 1;
  if (range && (range[1] || range[2]) && !filename) {
    start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    if (range[1] && range[2]) end = Math.min(Number(range[2]), size - 1);
    if (start > end) return res.status(416).set("Content-Range", `bytes */${size}`).end();
    res.status(206).set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  res.set({ "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Content-Length": end - start + 1 });
  if (filename) res.attachment(filename);
  else res.set("Cache-Control", "public, max-age=86400");
  if (data) return res.end(data.subarray(start, end + 1));
  bucket()
    .openDownloadStream(_id, { start, end: end + 1 })
    .on("error", () => res.end())
    .pipe(res);
};
