import axios from "axios";
import { Platform } from "react-native";

const API_IP = "192.168.1.9";
const PORT = "8081";

const BASE_URL = Platform.select({
  ios: `http://${API_IP}:${PORT}/api/v1`,
  android: `http://${API_IP}:${PORT}/api/v1`,
  default: `http://localhost:${PORT}/api/v1`,
});

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("API Error: ", {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data,
    });
    return Promise.reject(error);
  },
);
