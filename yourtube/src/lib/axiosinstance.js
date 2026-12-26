import axios from "axios";
import { auth } from "./firebase";

const axiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000",
});

axiosInstance.interceptors.request.use(async (config) => {
  const token = await auth.currentUser?.getIdToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const deviceid = localStorage.getItem("deviceid");
  if (deviceid) config.headers["X-Device-Id"] = deviceid;
  return config;
});

export default axiosInstance;
