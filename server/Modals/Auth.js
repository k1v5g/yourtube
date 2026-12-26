import mongoose from "mongoose";
const userschema = mongoose.Schema({
  email: { type: String, required: true },
  plan: { type: String, enum: ["free", "bronze", "silver", "gold"], default: "free" },
  name: { type: String },
  channelname: { type: String },
  description: { type: String },
  image: { type: String },
  theme: { type: String, enum: ["light", "dark"] },
  lastlogin: { type: Number },
  devices: { type: [String], select: false },
  locations: { type: [String], select: false },
  joinedon: { type: Date, default: Date.now },
});

export default mongoose.model("user", userschema);
