import users from "../Modals/Auth.js";
import { verifytoken } from "../controllers/login.js";

const open = [
  ["POST", /^\/user\/login$/],
  ["GET", /^\/video\/getall$/],
  ["GET", /^\/subscribe\/count\/[^/]+$/],
  ["GET", /^\/video\/file\/[^/]+$/],
  ["GET", /^\/comment\/[^/]+$/],
  ["GET", /^\/user\/[^/]+$/],
  ["POST", /^\/history\/views\/[^/]+$/],
];
const owned = /^\/(like|watch|history|download\/user|download\/plan|comment\/flagged|user\/update|user\/theme)\/([^/]+)$/;

export const gate = async (req, res, next) => {
  if (open.some(([method, path]) => method === req.method && path.test(req.path))) return next();
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    const account = token && (await verifytoken(token));
    const user = account && (await users.findOne({ email: account.email }).select("+devices"));
    if (!user || !user.devices?.includes(req.headers["x-device-id"]))
      return res.status(401).json({ message: "Sign in again" });
    req.uid = String(user._id);
    const match = req.path.match(owned);
    if (match && ["GET", "PATCH"].includes(req.method) && match[2] !== req.uid)
      return res.status(403).json({ message: "Not allowed" });
    if (req.method !== "GET" && req.body && typeof req.body === "object") {
      req.body.userId = req.uid;
      req.body.userid = req.uid;
    }
    next();
  } catch (error) {
    console.error(" gate error:", error.message);
    res.status(500).json({ message: "Something went wrong" });
  }
};
