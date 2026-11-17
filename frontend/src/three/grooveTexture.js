import * as THREE from "three";

export function createGrooveTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const c = size / 2;

  ctx.fillStyle = "#0b0b0e";
  ctx.fillRect(0, 0, size, size);

  // Fine concentric grooves, starting just outside the label
  // (label radius is 1/3 of the disc radius, so ~0.18 * size here)
  for (let r = size * 0.18; r < c - 6; r += 2.2) {
    ctx.strokeStyle = `rgba(255,255,255,${0.015 + Math.random() * 0.05})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Smooth "gaps" between songs, like on a real LP
  for (const f of [0.26, 0.33, 0.4, 0.46]) {
    ctx.strokeStyle = "rgba(0,0,0,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, size * f, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}