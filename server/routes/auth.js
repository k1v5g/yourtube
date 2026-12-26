import express from "express";
import { updateprofile, getuser } from "../controllers/auth.js";
import { login, updatetheme } from "../controllers/login.js";
const routes = express.Router();

routes.post("/login", login);
routes.patch("/update/:id", updateprofile);
routes.get("/:id", getuser);
routes.patch("/theme/:id", updatetheme);
export default routes;
