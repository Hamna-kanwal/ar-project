import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import {
  UploadError,
  downloadSourceUrl,
  isSafePublicIp,
  sanitizeFilename,
  validateHttpsUrl,
  validateImageBytes,
} from "../lib/uploadImage.mjs";

test("JSON sourceUrl HTTPS URL validation accepts public HTTPS", () => {
  const { hostname } = validateHttpsUrl("https://images.unsplash.com/photo-test.jpg");
  assert.equal(hostname, "images.unsplash.com");
});

test("JSON sourceUrl download succeeds for a public HTTPS host", async () => {
  const lookupImpl = async () => [{ address: "93.184.216.34", family: 4 }];
  const requestImpl = (_options, onResponse) => {
    const request = new EventEmitter();
    request.setTimeout = () => {};
    request.destroy = () => {};
    request.end = () => {
      const response = new EventEmitter();
      response.statusCode = 200;
      response.headers = {};
      response.resume = () => {};
      process.nextTick(() => {
        onResponse(response);
        response.emit("data", Buffer.from([0xff, 0xd8, 0xff]));
        response.emit("end");
      });
    };
    return request;
  };
  const bytes = await downloadSourceUrl("https://example.com/image.jpg", { lookupImpl, requestImpl });
  assert.deepEqual(bytes, Buffer.from([0xff, 0xd8, 0xff]));
});

test("unsafe URL rejection blocks local and private targets", () => {
  assert.throws(() => validateHttpsUrl("http://example.com/image.jpg"), UploadError);
  assert.throws(() => validateHttpsUrl("https://127.0.0.1/image.jpg"), UploadError);
  assert.throws(() => validateHttpsUrl("https://[::1]/image.jpg"), UploadError);
  assert.throws(() => validateHttpsUrl("https://10.0.0.1/image.jpg"), UploadError);
  assert.equal(isSafePublicIp("93.184.216.34"), true);
  assert.equal(isSafePublicIp("192.168.1.1"), false);
  assert.equal(isSafePublicIp("fe80::1"), false);
});

test("invalid content type is rejected by allowed type map", async () => {
  await assert.rejects(() => validateImageBytes("text/plain", Buffer.from("x")), /Unsupported image type/);
});

test("empty and oversized downloads are rejected", async () => {
  await assert.rejects(() => validateImageBytes("image/jpeg", Buffer.alloc(0)), /empty/);
  await assert.rejects(() => validateImageBytes("image/jpeg", Buffer.alloc(10 * 1024 * 1024 + 1)), /10MB/);
});

test("corrupt image bytes are rejected", async () => {
  await assert.rejects(() => validateImageBytes("image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x00])), /corrupt/);
});

test("multipart validation helper preserves real JPEG signature behavior", async () => {
  const bytes = Buffer.from([0xff, 0xd8, 0xff, 0x00]);
  await assert.rejects(() => validateImageBytes("image/jpeg", bytes), /corrupt/);
});

test("filename sanitization produces a safe upload identity", () => {
  assert.equal(sanitizeFilename("../../ar heating test.jpg"), "ar-heating-test-jpg");
  assert.equal(sanitizeFilename(""), "source-image");
});
