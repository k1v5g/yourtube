import express from "express";
import { getcount, getstatus, togglesubscription } from "../controllers/subscription.js";

const routes = express.Router();
routes.get("/count/:channelId", getcount);
routes.get("/status/:channelId", getstatus);
routes.post("/:channelId", togglesubscription);
export default routes;
