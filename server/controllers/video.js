import fs from "fs";
import mongoose from "mongoose";
import users from "../Modals/Auth.js";
import { savetogridfs } from "../filehelper/gridfs.js";
import video from "../Modals/video.js";
import { checkcomment } from "../filehelper/commentfilter.js";

const checktext = (title, description) => {
  const bad = title === undefined ? null : checkcomment(title, 150);
  if (bad) return `Title: ${bad}`;
  const other = description.trim() && checkcomment(description, 1000);
  return other ? `Description: ${other}` : null;
};

export const uploadvideo = async (req, res) => {
  if (req.file === undefined) {
    return res
      .status(404)
      .json({ message: "plz upload a mp4 video file only" });
  } else {
    if (req.body.uploader !== req.uid) {
      fs.unlink(req.file.path, () => {});
      return res.status(403).json({ message: "Not allowed" });
    }
    const description = (req.body.description || "").trim();
    const problem = checktext(req.body.videotitle, description);
    if (problem) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message: problem });
    }
    try {
      const id = await savetogridfs(req.file);
      const file = new video({
        videotitle: req.body.videotitle,
        filename: req.file.originalname,
        filepath: `video/file/${id}`,
        filetype: req.file.mimetype,
        filesize: req.file.size,
        videochanel: req.body.videochanel,
        uploader: req.body.uploader,
        premium: req.body.premium === "true",
        description,
        duration: Math.min(Math.max(Math.round(Number(req.body.duration)) || 0, 0), 86400),
      });
      await file.save();
      return res.status(201).json("file uploaded successfully");
    } catch (error) {
      console.error(" error:", error);
      return res.status(500).json({ message: "Something went wrong" });
    } finally {
      fs.unlink(req.file.path, () => {});
    }
  }
};
export const updatedescription = async (req, res) => {
  const description = (req.body.description || "").trim();
  try {
    const file = await video.findById(req.params.id);
    if (!file) return res.status(404).json({ message: "Video not found" });
    if (file.uploader !== req.uid) return res.status(403).json({ message: "Not allowed" });
    const problem = checktext(undefined, description);
    if (problem) return res.status(400).json({ message: problem });
    file.description = description;
    await file.save();
    return res.status(200).json({ description });
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
export const getallvideo = async (req, res) => {
  try {
    const files = await video.find();
    const ids = [...new Set(files.map((f) => f.uploader))].filter((id) => mongoose.Types.ObjectId.isValid(id));
    const owners = await users.find({ _id: { $in: ids } }).select("image");
    const images = Object.fromEntries(owners.map((o) => [String(o._id), o.image]));
    return res.status(200).send(files.map((f) => ({ ...f.toObject(), uploaderimage: images[f.uploader] })));
  } catch (error) {
    console.error(" error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
