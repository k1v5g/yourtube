import crypto from "crypto";
import fs from "fs";
import path from "path";
import users from "../Modals/Auth.js";
import video from "../Modals/video.js";
import download from "../Modals/download.js";
import payment from "../Modals/payment.js";
import { sendfile } from "../filehelper/gridfs.js";
import { plans } from "../filehelper/plans.js";
import { sendinvoice } from "../filehelper/sendmail.js";

const busy = new Set();

const fail = (res, error) => {
  console.error(" error:", error);
  return res.status(500).json({ message: "Something went wrong" });
};
const todaysvideos = async (userId) => {
  const offset = 5.5 * 60 * 60 * 1000;
  const day = 24 * 60 * 60 * 1000;
  const start = new Date(Math.floor((Date.now() + offset) / day) * day - offset);
  const list = await download.find({ viewer: userId, createdAt: { $gte: start } });
  return [...new Set(list.map((item) => String(item.videoid)))];
};
const razorpay = async (url, body) => {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const response = await fetch(`https://api.razorpay.com/v1/${url}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.description || "Razorpay error");
  return data;
};

export const downloadvideo = async (req, res) => {
  const { userId } = req.body;
  const { videoId } = req.params;
  if (busy.has(userId)) return res.status(429).json({ message: "A download is already starting" });
  busy.add(userId);
  try {
    const user = await users.findById(userId);
    const file = await video.findById(videoId);
    if (!user || !file || (!file.filepath.startsWith("video/file/") && !fs.existsSync(file.filepath))) return res.status(404).json({ message: "Video not found" });
    if (file.premium && user.plan === "free" && file.uploader !== userId)
      return res.status(403).json({ message: "Premium video. Upgrade your plan." });
    const today = await todaysvideos(userId);
    if (!today.includes(videoId)) {
      const { limit } = plans[user.plan];
      if (limit !== null && today.length >= limit)
        return res.status(403).json({ message: "Daily download limit reached. Upgrade your plan." });
      await download.create({ viewer: userId, videoid: videoId, plan: user.plan });
    }
    if (file.filepath.startsWith("video/file/")) return await sendfile(req, res, file.filepath.split("/").pop(), file.filename);
    return res.download(path.resolve(file.filepath), file.filename);
  } catch (error) {
    return fail(res, error);
  } finally {
    busy.delete(userId);
  }
};
export const getdownloads = async (req, res) => {
  const { userId } = req.params;
  try {
    const user = await users.findById(userId);
    const downloads = await download.find({ viewer: userId }).populate("videoid").sort({ createdAt: -1 });
    const today = await todaysvideos(userId);
    return res.status(200).json({ plan: user.plan, limit: plans[user.plan].limit, minutes: plans[user.plan].minutes, used: today.length, downloads });
  } catch (error) {
    return fail(res, error);
  }
};
export const getplan = async (req, res) => {
  try {
    const user = await users.findById(req.params.userId);
    return res.status(200).json({ plan: user.plan, minutes: plans[user.plan].minutes });
  } catch (error) {
    return fail(res, error);
  }
};
export const createorder = async (req, res) => {
  const { userId, plan } = req.body;
  try {
    const user = await users.findById(userId);
    if (!user || !Object.hasOwn(plans, plan) || plans[plan].rank <= plans[user.plan].rank)
      return res.status(400).json({ message: "Invalid plan" });
    const order = await razorpay("orders", {
      amount: plans[plan].price * 100,
      currency: "INR",
      notes: { userId, plan },
    });
    return res.status(200).json({ key: process.env.RAZORPAY_KEY_ID, order });
  } catch (error) {
    return fail(res, error);
  }
};
export const verifypayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  try {
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    if (expected !== razorpay_signature) return res.status(400).json({ message: "Payment verification failed" });
    const { notes } = await razorpay(`orders/${razorpay_order_id}`);
    const user = await users.findById(notes.userId);
    if (plans[notes.plan].rank > plans[user.plan].rank) await users.findByIdAndUpdate(notes.userId, { plan: notes.plan });
    if (!(await payment.exists({ orderid: razorpay_order_id }))) {
      const record = await payment.create({
        viewer: notes.userId,
        plan: notes.plan,
        amount: plans[notes.plan].price,
        orderid: razorpay_order_id,
        paymentid: razorpay_payment_id,
      });
      sendinvoice(user, record).catch((error) => console.error(" mail error:", error.message));
    }
    return res.status(200).json({ plan: notes.plan });
  } catch (error) {
    return fail(res, error);
  }
};
