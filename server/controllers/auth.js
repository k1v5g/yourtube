import mongoose from "mongoose";
import users from "../Modals/Auth.js";

const withadmin = (user) => {
  const isadmin = user.email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase();
  console.log("login:", user.email, "| admin:", process.env.ADMIN_EMAIL, "|", isadmin);
  return { ...user.toObject(), isadmin };
};

export const login = async (req, res) => {
  const { email, name, image } = req.body;

  try {
    const existingUser = await users.findOne({ email });

    if (!existingUser) {
      const newUser = await users.create({ email, name, image });
      return res.status(201).json({ result: withadmin(newUser) });
    } else {
      return res.status(200).json({ result: withadmin(existingUser) });
    }
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const getuser = async (req, res) => {
  try {
    const user = await users.findById(req.params.id).select("-email");
    return res.status(200).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const updateprofile = async (req, res) => {
  const { id: _id } = req.params;
  const { channelname, description } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(500).json({ message: "User unavailable..." });
  }
  try {
    const updatedata = await users.findByIdAndUpdate(
      _id,
      {
        $set: {
          channelname: channelname,
          description: description,
        },
      },
      { new: true }
    );
    return res.status(201).json(withadmin(updatedata));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
