import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import https from "node:https";
import sharp from "sharp";

export const MAX_BYTES = 10 * 1024 * 1024;
export const ALLOWED_TYPES = new Map([
  ["image/jpeg", { extension: "jpg", signatures: [0xff, 0xd8, 0xff] }],
  ["image/png", { extension: "png", signatures: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  ["image/webp", { extension: "webp", signatures: null }],
  ["image/gif", { extension: "gif", signatures: [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61], [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]] }],
]);

export class UploadError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function startsWith(bytes, signatures) {
  if (Array.isArray(signatures[0])) {
    return signatures.some((signature) => signature.every((byte, index) => bytes[index] === byte));
  }
  return signatures.every((byte, index) => bytes[index] === byte);
}

export function matchesFileSignature(type, bytes) {
  if (type === "image/webp") {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return startsWith(bytes, ALLOWED_TYPES.get(type).signatures);
}

export async function validateImageBytes(type, bytes) {
  if (!ALLOWED_TYPES.has(type)) {
    throw new UploadError("unsupported_type", "Unsupported image type");
  }
  if (bytes.byteLength <= 0) {
    throw new UploadError("empty", "Image download is empty");
  }
  if (bytes.byteLength > MAX_BYTES) {
    throw new UploadError("too_large", "Image download exceeds 10MB limit");
  }
  if (!matchesFileSignature(type, bytes)) {
    throw new UploadError("corrupt", "The downloaded file is corrupt or does not match its image type");
  }
  try {
    const metadata = await sharp(bytes, { failOn: "error" }).metadata();
    if (!metadata.width || !metadata.height) {
      throw new Error("missing dimensions");
    }
  } catch {
    throw new UploadError("corrupt", "The downloaded image is corrupt or incomplete");
  }
}

function ipv4ToInt(address) {
  const parts = address.split(".").map(Number);
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function inCidr(value, network, prefix) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return ((value & mask) >>> 0) === ((network & mask) >>> 0);
}

export function isSafePublicIp(address) {
  const version = isIP(address);
  if (version === 4) {
    const value = ipv4ToInt(address);
    const blocked = [
      [ipv4ToInt("0.0.0.0"), 8],
      [ipv4ToInt("10.0.0.0"), 8],
      [ipv4ToInt("100.64.0.0"), 10],
      [ipv4ToInt("127.0.0.0"), 8],
      [ipv4ToInt("169.254.0.0"), 16],
      [ipv4ToInt("172.16.0.0"), 12],
      [ipv4ToInt("192.0.0.0"), 24],
      [ipv4ToInt("192.0.2.0"), 24],
      [ipv4ToInt("192.168.0.0"), 16],
      [ipv4ToInt("198.51.100.0"), 24],
      [ipv4ToInt("203.0.113.0"), 24],
      [ipv4ToInt("224.0.0.0"), 4],
      [ipv4ToInt("240.0.0.0"), 4],
    ];
    return !blocked.some(([network, prefix]) => inCidr(value, network, prefix));
  }

  if (version === 6) {
    const normalized = address.toLowerCase();
    if (normalized === "::" || normalized === "::1") return false;
    if (/^::ffff:(\d+\.\d+\.\d+\.\d+)/.test(normalized)) {
      return isSafePublicIp(normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)/)[1]);
    }
    if (/^::(?:ffff:)?0*(?:127|10|192\.168|169\.254)\./.test(normalized)) return false;
    if (/^(fc|fd)/.test(normalized)) return false;
    if (/^fe[89ab]/.test(normalized)) return false;
    if (/^ff/.test(normalized)) return false;
    if (/^2001:(db8|0000):/.test(normalized)) return false;
    if (/^2001:0:/.test(normalized)) return false;
    if (/^2002:/i.test(normalized)) return false;
    if (/^64:ff9b:/i.test(normalized)) return false;
    if (/^3fff:/i.test(normalized)) return false;
    return /^([2-3][0-9a-f]{0,3}:)/.test(normalized);
  }
  return false;
}

export function validateHttpsUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new UploadError("invalid_url", "Source URL is invalid");
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new UploadError("unsafe_url", "Source URL must be an HTTPS URL without credentials");
  }
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    /\.(local|internal|home|lan|localdomain)$/.test(hostname)
  ) {
    throw new UploadError("unsafe_url", "Source URL points to an unsafe host");
  }
  if (isIP(hostname) && !isSafePublicIp(hostname)) {
    throw new UploadError("unsafe_url", "Source URL points to an unsafe IP address");
  }
  return { url, hostname };
}

async function resolvePublicHost(hostname, lookupImpl) {
  if (isIP(hostname)) {
    if (!isSafePublicIp(hostname)) {
      throw new UploadError("unsafe_url", "Source URL points to an unsafe IP address");
    }
    return { address: hostname, family: isIP(hostname) };
  }
  let addresses;
  try {
    addresses = await lookupImpl(hostname, { all: true, verbatim: true });
  } catch {
    throw new UploadError("unsafe_url", "Source host could not be resolved");
  }
  if (!addresses.length || addresses.some(({ address }) => !isSafePublicIp(address))) {
    throw new UploadError("unsafe_url", "Source host resolves to an unsafe IP address");
  }
  return addresses[0];
}

function requestDownload(url, resolved, timeoutMs, onResponse, onError, requestImpl) {
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  const lookup = (_hostname, options, callback) => {
    if (options?.all) {
      callback(null, [{ address: resolved.address, family: resolved.family }]);
    } else {
      callback(null, resolved.address, resolved.family);
    }
  };
  const request = requestImpl({
    protocol: "https:",
    hostname,
    port: url.port || 443,
    path: `${url.pathname}${url.search}`,
    method: "GET",
    headers: {
      Accept: "image/*",
      "User-Agent": "ARHeatingUpload/1.0",
    },
    lookup,
    servername: hostname,
    rejectUnauthorized: true,
  }, onResponse);
  request.setTimeout(timeoutMs, () => request.destroy(new Error("Source download timed out")));
  request.on("error", onError);
  request.end();
}

export async function downloadSourceUrl(value, options = {}) {
  const timeoutMs = options.timeoutMs || 10000;
  const maxBytes = options.maxBytes || MAX_BYTES;
  const lookupImpl = options.lookupImpl || lookup;
  const requestImpl = options.requestImpl || https.request;
  let current = value;
  const redirects = new Set();

  for (let redirectCount = 0; redirectCount <= 5; redirectCount += 1) {
    const { url, hostname } = validateHttpsUrl(current);
    if (redirects.has(url.href)) {
      throw new UploadError("unsafe_url", "Source URL redirect loop");
    }
    redirects.add(url.href);
    const resolved = await resolvePublicHost(hostname, lookupImpl);

    const bytes = await new Promise((resolve, reject) => {
      requestDownload(url, resolved, timeoutMs, (response) => {
        const status = response.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status)) {
          const location = response.headers.location;
          response.resume();
          if (!location) {
            reject(new UploadError("invalid_url", "Source redirect has no Location header"));
          } else {
            try {
              resolve({ redirect: new URL(location, url).href });
            } catch {
              reject(new UploadError("invalid_url", "Source redirect URL is invalid"));
            }
          }
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          reject(new UploadError("download_failed", `Source URL returned status ${status}`));
          return;
        }
        const contentLength = Number(response.headers["content-length"] || 0);
        if (contentLength > maxBytes) {
          response.resume();
          reject(new UploadError("too_large", "Image download exceeds 10MB limit"));
          return;
        }
        const chunks = [];
        let size = 0;
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > maxBytes) {
            response.destroy(new UploadError("too_large", "Image download exceeds 10MB limit"));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => resolve({ bytes: Buffer.concat(chunks) }));
        response.on("error", (error) => {
          reject(error instanceof UploadError ? error : new UploadError("download_failed", "Image download failed"));
        });
      }, (error) => {
        reject(error instanceof UploadError ? error : new UploadError("download_failed", "Image download failed"));
      }, requestImpl);
    });

    if (bytes.redirect) {
      if (redirectCount === 5) {
        throw new UploadError("unsafe_url", "Too many source URL redirects");
      }
      current = bytes.redirect;
      continue;
    }
    if (!bytes.bytes || bytes.bytes.byteLength <= 0) {
      throw new UploadError("empty", "Image download is empty");
    }
    return bytes.bytes;
  }
  throw new UploadError("unsafe_url", "Too many source URL redirects");
}

export function sanitizeFilename(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "source-image";
}
