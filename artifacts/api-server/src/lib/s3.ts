import { S3Client } from "@aws-sdk/client-s3";

/**
 * S3 configuration for serving private training videos via short-lived
 * presigned URLs (deployment "Model B").
 *
 * Credentials are resolved by the AWS SDK default provider chain, so on a
 * server you can use either an attached IAM role (preferred) or the
 * AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY environment variables. We never
 * read secrets directly here.
 */
export interface S3Config {
  bucket: string;
  region: string;
  /** Optional key prefix (folder) that every video object must live under. */
  prefix: string;
  /** Lifetime of a generated presigned URL, in seconds. */
  expiresInSeconds: number;
}

let cachedClient: S3Client | null = null;

/** Returns the S3 config, or null if S3 has not been configured via env. */
export function getS3Config(): S3Config | null {
  const bucket = process.env["S3_BUCKET"];
  const region = process.env["AWS_REGION"] ?? process.env["S3_REGION"];

  if (!bucket || !region) {
    return null;
  }

  const rawExpires = process.env["S3_PRESIGN_EXPIRES_SECONDS"];
  const parsedExpires = rawExpires ? Number(rawExpires) : NaN;
  const expiresInSeconds =
    Number.isFinite(parsedExpires) && parsedExpires > 0
      ? Math.min(parsedExpires, 60 * 60 * 12) // cap at 12h
      : 60 * 15; // default 15 minutes

  let prefix = process.env["S3_VIDEO_PREFIX"] ?? "";
  // Normalise: no leading slash, ensure a single trailing slash when present.
  prefix = prefix.replace(/^\/+/, "");
  if (prefix.length > 0 && !prefix.endsWith("/")) {
    prefix = `${prefix}/`;
  }

  return { bucket, region, prefix, expiresInSeconds };
}

export function isS3Configured(): boolean {
  return getS3Config() !== null;
}

/** Lazily constructs (and caches) the S3 client for the configured region. */
export function getS3Client(config: S3Config): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({ region: config.region });
  }
  return cachedClient;
}

/**
 * Validates a caller-supplied (relative) video key. The frontend sends a key
 * relative to the configured prefix (e.g. "ED_intro.mp4"); the prefix is added
 * separately by resolveObjectKey. This guards against path traversal and only
 * allows known media extensions.
 */
const KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._/\- ]*$/;
const ALLOWED_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v"];

export function isValidVideoKey(key: string): boolean {
  if (!key || key.length > 512) return false;
  if (key.includes("..")) return false;
  if (key.startsWith("/")) return false;
  if (!KEY_PATTERN.test(key)) return false;

  const lower = key.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) return false;

  return true;
}

/**
 * Resolves the full S3 object key by applying the configured prefix to a
 * relative key. Idempotent: if the caller already included the prefix, it is
 * not added twice. This makes S3_VIDEO_PREFIX a pure config knob — changing it
 * needs only a config/Vault update and a pod restart, not a frontend rebuild.
 */
export function resolveObjectKey(key: string, prefix: string): string {
  if (!prefix) return key;
  if (key === prefix || key.startsWith(prefix)) return key;
  return `${prefix}${key}`;
}
