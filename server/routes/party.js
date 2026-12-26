import express from "express";
import { createparty, geticeservers } from "../controllers/party.js";

const routes = express.Router();
routes.post("/create", createparty);
routes.get("/ice", geticeservers);
export default routes;
