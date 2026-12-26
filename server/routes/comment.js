import express from "express";
import { deletecomment, getallcomment, postcomment , editcomment, reactcomment, reportcomment, translatecomment, getflagged, reviewcomment } from "../controllers/comment.js";


const routes = express.Router();
routes.get("/:videoid", getallcomment);
routes.post("/postcomment", postcomment);
routes.delete("/deletecomment/:id", deletecomment);
routes.post("/editcomment/:id", editcomment);
routes.post("/react/:id", reactcomment);
routes.post("/report/:id", reportcomment);
routes.post("/translate/:id", translatecomment);
routes.get("/flagged/:userId", getflagged);
routes.post("/review/:id", reviewcomment);
export default routes;
