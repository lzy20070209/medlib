import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const DRIVER = process.env.STORAGE_DRIVER || 'local';
const LOCAL_DIR = path.resolve(process.env.LOCAL_STORAGE_DIR || './.private-storage');
const SIGN_SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';

let s3: S3Client | null = null;
function getS3(): S3Client {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || '',
        secretAccessKey: process.env.S3_SECRET_KEY || '',
      },
    });
  }
  return s3;
}

function safeKey(key: string): string {
  const cleaned = key.replace(/[^a-zA-Z0-9/_\-.]/g, '_').replace(/\.\./g, '_');
  return cleaned.replace(/^\/+/, '');
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<string> {
  const k = safeKey(key);
  if (DRIVER === 's3') {
    await getS3().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: k,
        Body: body,
        ContentType: contentType,
      }),
    );
    return k;
  }
  const full = path.join(LOCAL_DIR, k);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, body);
  return k;
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  const k = safeKey(key);
  if (DRIVER === 's3') {
    const res = await getS3().send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: k }),
    );
    const arr = await res.Body!.transformToByteArray();
    return Buffer.from(arr);
  }
  return fs.readFile(path.join(LOCAL_DIR, k));
}

export async function deleteObject(key: string): Promise<void> {
  const k = safeKey(key);
  if (DRIVER === 's3') {
    await getS3().send(
      new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: k }),
    );
    return;
  }
  try {
    await fs.unlink(path.join(LOCAL_DIR, k));
  } catch {
    /* 文件不存在则忽略 */
  }
}

export function signLocalFile(key: string, exp: number): string {
  const sig = crypto
    .createHmac('sha256', SIGN_SECRET)
    .update(`${key}.${exp}`)
    .digest('hex');
  return `/api/files?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}`;
}

export function verifyLocalFile(key: string, exp: number, sig: string): boolean {
  if (!key || !exp || Date.now() > exp) return false;
  const expected = crypto
    .createHmac('sha256', SIGN_SECRET)
    .update(`${key}.${exp}`)
    .digest('hex');
  return expected === sig;
}

export async function getSignedObjectUrl(
  key: string,
  expiresIn = 300,
): Promise<string> {
  const k = safeKey(key);
  if (DRIVER === 's3') {
    return getSignedUrl(
      getS3(),
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: k }),
      { expiresIn },
    );
  }
  return signLocalFile(k, Date.now() + expiresIn * 1000);
}
