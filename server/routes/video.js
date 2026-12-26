import express from "express";
import { getallvideo, updatedescription, uploadvideo } from "../controllers/video.js";
import { sendfile } from "../filehelper/gridfs.js";
import upload from "../filehelper/filehelper.js";

const routes = express.Router();

const receive = (req, res, next) =>
  upload.single("file")(req, res, (error) =>
    error ? res.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "Video must be under 50 MB" : "Upload failed" }) : next()
  );

routes.post("/upload", receive, uploadvideo);
routes.get("/file/:id", (req, res) => sendfile(req, res, req.params.id).catch(() => res.status(500).end()));
routes.get("/getall", getallvideo);
routes.patch("/:id/description", updatedescription);
export default routes;
