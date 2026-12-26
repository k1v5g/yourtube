import mongoose from "mongoose";
const paymentschema = mongoose.Schema(
  {
    viewer: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
    plan: String,
    amount: Number,
    orderid: { type: String, unique: true },
    paymentid: String,
  },
  { timestamps: true }
);

export default mongoose.model("payment", paymentschema);
