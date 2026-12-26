import mongoose from "mongoose";
const otpschema = mongoose.Schema({
  key: { type: String, unique: true },
  code: String,
  attempts: { type: Number, default: 0 },
  sentat: Date,
  expires: { type: Date, expires: 0 },
});

export default mongoose.model("otp", otpschema);
