import crypto from "crypto";
import users from "../Modals/Auth.js";
import otps from "../Modals/otp.js";
import { isdefaultavatar, makeavatar } from "../filehelper/avatar.js";

const hash = (code) => crypto.createHash("sha256").update(code).digest("hex");

const tokens = new Map();

export const verifytoken = async (idToken) => {
  const hit = tokens.get(idToken);
  if (hit && hit.exp * 1000 > Date.now()) return hit;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await response.json();
  if (!data.users?.[0]?.email) return null;
  const { auth_time, exp } = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url"));
  const account = { email: data.users[0].email, authtime: auth_time, exp: Math.min(exp, Math.floor(Date.now() / 1000) + 300) };
  if (tokens.size > 500) tokens.delete(tokens.keys().next().value);
  tokens.set(idToken, account);
  return account;
};

const sendotp = async (email, key) => {
  const old = await otps.findOne({ key });
  if (old && old.expires > new Date() && Date.now() - old.sentat < 60000) return;
  const code = String(crypto.randomInt(100000, 1000000));
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [email],
      subject: "Your YourTube verification code",
      text: `Your code is ${code}. It expires in 5 minutes.`,
    }),
  });
  if (!response.ok) throw new Error((await response.json()).message);
  await otps.findOneAndUpdate(
    { key },
    { code: hash(code), attempts: 0, sentat: new Date(), expires: new Date(Date.now() + 5 * 60000) },
    { upsert: true }
  );
};

export const login = async (req, res) => {
  const { idToken, name, image, deviceId, location, otp } = req.body;
  try {
    const account = idToken && (await verifytoken(idToken));
    if (!account || !deviceId) return res.status(401).json({ message: "Sign in again" });
    const { email, authtime } = account;
    let user = await users.findOne({ email }).select("+devices +locations");
    const trusted = user?.devices?.includes(deviceId) && (!location || user.locations.includes(location));
    if (!trusted) {
      const key = `${email}|${deviceId}`;
      if (!otp) {
        await sendotp(email, key);
        return res.status(200).json({ otpRequired: true });
      }
      const record = await otps.findOneAndUpdate(
        { key, expires: { $gt: new Date() }, attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } }
      );
      if (!record || record.code !== hash(String(otp)))
        return res.status(400).json({ message: "Wrong or expired code" });
      await record.deleteOne();
    }
    if (!user) user = new users({ email, name, image });
    if (isdefaultavatar(user.image)) user.image = makeavatar(user.name, email);
    user.devices.addToSet(deviceId);
    if (location) user.locations.addToSet(location);
    if (user.lastlogin !== authtime) {
      const hour = new Date(authtime * 1000 + 5.5 * 3600000).getUTCHours();
      user.theme = hour >= 10 && hour < 12 ? "light" : "dark";
      user.lastlogin = authtime;
    }
    await user.save();
    const { devices, locations, ...result } = user.toObject();
    result.isadmin = email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase();
    return res.status(200).json({ result });
  } catch (error) {
    console.error(" login error:", error.message);
    return res.status(500).json({ message: "Could not sign in" });
  }
};

export const updatetheme = async (req, res) => {
  const { theme } = req.body;
  if (!["light", "dark"].includes(theme)) return res.status(400).json({ message: "Invalid theme" });
  try {
    await users.findByIdAndUpdate(req.params.id, { theme });
    return res.status(200).json({ theme });
  } catch (error) {
    return res.status(500).json({ message: "Something went wrong" });
  }
};
