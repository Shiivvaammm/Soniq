import { tracks } from "../data/tracks";

let cache = null;

// Simulates a network request (400ms) once, then serves from cache.
export function fetchTracks() {
  cache ??= new Promise((resolve) => setTimeout(() => resolve(tracks), 400));
  return cache;
}