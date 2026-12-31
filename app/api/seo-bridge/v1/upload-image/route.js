import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import {
  ALLOWED_TYPES,
  MAX_BYTES,
  UploadError,
  downloadSourceUrl,
  matchesFileSignature,
  sanitizeFilename,
  validateImageBytes,
} from "@/lib/uploadImage.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

    const contentType = request.headers.get("content-type") || "";
    let bytes;
    let uploadType;
    let uploadId;

    if (contentType.toLowerCase().startsWith("application/json")) {
      let json;
      try {
        json = await request.json();
      } catch {
        return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
      }
      const sourceUrl = typeof json?.sourceUrl === "string" ? json.sourceUrl.trim() : "";
      const filename = typeof json?.filename === "string" ? json.filename : "";
      const providedType = typeof json?.contentType === "string" ? json.contentType.trim().toLowerCase() : "";
      if (!sourceUrl) {
        return NextResponse.json({ error: "sourceUrl is required" }, { status: 400 });
      }
      if (!ALLOWED_TYPES.has(providedType)) {
        return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
      }
      try {
        bytes = await downloadSourceUrl(sourceUrl);
        await validateImageBytes(providedType, bytes);
      } catch (error) {
        if (error instanceof UploadError) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        throw error;
      }
      uploadType = providedType;
      uploadId = sanitizeFilename(filename);
    } else {
      let formData;
      const raw = Buffer.from(await request.arrayBuffer());
      try {
        formData = await new Response(raw, { headers: { "content-type": contentType } }).formData();
      } catch (error) {
        // Temporary log to find why the multipart body cannot be read
        console.error("formData failed:", {
          contentType,
          contentLength,
          received: raw.byteLength,
          start: raw.subarray(0, 180).toString("latin1"),
          end: raw.subarray(-60).toString("latin1"),
          cause: error?.cause?.message,
        });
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
      bytes = Buffer.from(await file.arrayBuffer());
      if (bytes.byteLength !== file.size) {
        return NextResponse.json({ error: "Image upload is incomplete. Please retry the file upload." }, { status: 400 });
      }
      if (!matchesFileSignature(file.type, bytes)) {
        return NextResponse.json({ error: "The uploaded file is corrupt or does not match its image type" }, { status: 400 });
      }
      try {
        await validateImageBytes(file.type, bytes);
      } catch {
        return NextResponse.json({ error: "The uploaded image is corrupt or incomplete" }, { status: 400 });
      }
      uploadType = file.type;
      uploadId = String(request.headers.get("x-upload-id") || randomUUID());
    }

    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const extension = ALLOWED_TYPES.get(uploadType).extension;
    uploadId = uploadId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || randomUUID();
    const pathname = `blog/${sha256}-${uploadId}.${extension}`;

    const blob = await put(pathname, bytes, {
      access: "public",
      contentType: uploadType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return NextResponse.json({
      success: true,
      url: blob.url,
      pathname: blob.pathname,
      sha256,
      bytes: bytes.byteLength,
      type: uploadType,
    });
  } catch (error) {
    console.error("image upload failed:", error);
    return NextResponse.json({ error: "Image upload failed. Please retry." }, { status: 500 });
  }
}