import { request } from "./client";

export const fetchProfile = () => request("/api/profile");
export const saveProfile = (data) => request("/api/profile", { method: "PUT", body: data });