import mongoose from "mongoose";
import users from "../Modals/Auth.js";
import subscription from "../Modals/subscription.js";

const fail = (res, error) => {
  console.error(" error:", error);
  return res.status(500).json({ message: "Something went wrong" });
};

export const togglesubscription = async (req, res) => {
  const { channelId } = req.params;
  try {
    if (channelId === req.uid) return res.status(400).json({ message: "You can't subscribe to your own channel" });
    if (!mongoose.Types.ObjectId.isValid(channelId) || !(await users.exists({ _id: channelId })))
      return res.status(404).json({ message: "Channel not found" });
    const removed = await subscription.findOneAndDelete({ subscriber: req.uid, channel: channelId });
    if (!removed) await subscription.create({ subscriber: req.uid, channel: channelId });
    const count = await subscription.countDocuments({ channel: channelId });
    return res.status(200).json({ subscribed: !removed, count });
  } catch (error) {
    return fail(res, error);
  }
};
export const getcount = async (req, res) => {
  try {
    return res.status(200).json({ count: await subscription.countDocuments({ channel: req.params.channelId }) });
  } catch (error) {
    return fail(res, error);
  }
};
export const getstatus = async (req, res) => {
  try {
    const found = await subscription.exists({ subscriber: req.uid, channel: req.params.channelId });
    return res.status(200).json({ subscribed: !!found });
  } catch (error) {
    return fail(res, error);
  }
};
