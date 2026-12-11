import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ["image/jpeg", { extension: "jpg", signatures: [0xff, 0xd8, 0xff] }],
  ["image/png", { extension: "png", signatures: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  ["image/webp", { extension: "webp", signatures: null }],
  ["image/gif", { extension: "gif", signatures: [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61], [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]] }],
]);

function startsWith(bytes, signatures) {
  if (Array.isArray(signatures[0])) {
    return signatures.some((signature) => signature.every((byte, index) => bytes[index] === byte));
  }
  return signatures.every((byte, index) => bytes[index] === byte);
}

function matchesFileSignature(type, bytes) {
  if (type === "image/webp") {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return startsWith(bytes, ALLOWED_TYPES.get(type).signatures);
}

export async function POST(request) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const apiKey = request.headers.get("x-api-key") || "";
    const expectedKey = process.env.SEO_BRIDGE_UPLOAD_KEY || process.env.SEO_BRIDGE_KEY_1;

    if (!expectedKey || (token !== expectedKey && apiKey !== expectedKey)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_BYTES + 1024 * 1024) {
      return NextResponse.json({ error: "Image upload exceeds 10MB limit" }, { status: 413 });
    }

    let formData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Multipart image upload is incomplete or invalid" }, { status: 400 });
    }

    const file = formData.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: "Image file is empty" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10MB limit" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.byteLength !== file.size) {
      return NextResponse.json({ error: "Image upload is incomplete. Please retry the file upload." }, { status: 400 });
    }

    if (!matchesFileSignature(file.type, bytes)) {
      return NextResponse.json({ error: "The uploaded file is corrupt or does not match its image type" }, { status: 400 });
    }

    try {
      const metadata = await sharp(bytes, { failOn: "error" }).metadata();
      if (!metadata.width || !metadata.height) {
        throw new Error("missing dimensions");
      }
    } catch {
      return NextResponse.json({ error: "The uploaded image is corrupt or incomplete" }, { status: 400 });
    }

    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const extension = ALLOWED_TYPES.get(file.type).extension;
    const uploadId = String(request.headers.get("x-upload-id") || randomUUID()).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
    const pathname = `blog/${sha256}-${uploadId}.${extension}`;

    const blob = await put(pathname, bytes, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return NextResponse.json({
      success: true,
      url: blob.url,
      pathname: blob.pathname,
      sha256,
      bytes: bytes.byteLength,
      type: file.type,
    });
  } catch (error) {
    console.error("image upload failed:", error);
    return NextResponse.json({ error: "Image upload failed. Please retry." }, { status: 500 });
  }
}