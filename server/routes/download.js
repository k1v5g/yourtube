import express from "express";
import { downloadvideo, getdownloads, createorder, verifypayment, getplan } from "../controllers/download.js";

const routes = express.Router();
routes.post("/file/:videoId", downloadvideo);
routes.get("/user/:userId", getdownloads);
routes.post("/order", createorder);
routes.post("/verify", verifypayment);
routes.get("/plan/:userId", getplan);
export default routes;
