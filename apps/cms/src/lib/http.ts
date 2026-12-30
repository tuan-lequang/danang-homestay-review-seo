import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const pgErr = error as { code?: unknown; cause?: { code?: unknown } };
  return pgErr.code === '23505' || pgErr.cause?.code === '23505';
}

export function isPgForeignKeyViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const pgErr = error as { code?: unknown; cause?: { code?: unknown } };
  return pgErr.code === '23503' || pgErr.cause?.code === '23503';
}

export interface FieldErrors {
  [field: string]: string;
}

export function formatZodError(error: ZodError): { message: string; fieldErrors: FieldErrors } {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const firstMessage = error.issues[0]?.message ?? 'Dữ liệu đầu vào không hợp lệ.';
  return { message: firstMessage, fieldErrors };
}

export function redactSensitiveText(input: string): string {
  return input
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[REDACTED_DB_URL]')
    .replace(/cloudinary:\/\/[^\s'"]+/gi, '[REDACTED_CLOUDINARY_URL]')
    .replace(/(bearer\s+)[a-z0-9._-]+/gi, '$1[REDACTED]')
    .replace(
      /(secret|password|token|cookie|authorization|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[REDACTED]',
    );
}

export function safeLogError(context: string, error: unknown): void {
  const rawMessage = error instanceof Error ? error.message : String(error);
  console.error(`[CMS:${context}] ${redactSensitiveText(rawMessage)}`);
}

export function safeLogWarn(context: string, message: string): void {
  console.warn(`[CMS:${context}] ${redactSensitiveText(message)}`);
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function jsonCreated<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 });
}

export function jsonError(
  message: string,
  status = 400,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'local';
}
