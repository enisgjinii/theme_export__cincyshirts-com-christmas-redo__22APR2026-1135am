export function toDisplayText(value, fallback = 'An unexpected error occurred.') {
  if (value == null || value === '') return fallback
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  if (value instanceof Error) {
    return value.message ? String(value.message) : fallback
  }

  if (typeof value === 'object') {
    if (typeof value.message === 'string' && value.message.trim()) {
      return value.message
    }

    if (typeof value.code === 'string' && typeof value.message !== 'undefined') {
      return `${value.code}: ${toDisplayText(value.message, fallback)}`
    }

    try {
      return JSON.stringify(value, null, 2)
    } catch {
      return fallback
    }
  }

  return String(value)
}

export class DashboardApiError extends Error {
  constructor(message, options = {}) {
    super(toDisplayText(message))
    this.name = 'DashboardApiError'
    this.status = options.status
    this.code = options.code
    this.payload = options.payload
    this.raw = options.raw
  }
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  })

  const raw = await response.text()
  const contentType = response.headers.get('content-type') || ''
  const parsed = raw ? safeJsonParse(raw) : null

  if (raw && !parsed) {
    const looksLikeHtml = /<!doctype html>|<html[\s>]/i.test(raw)

    throw new DashboardApiError(
      looksLikeHtml
        ? 'Expected dashboard API JSON but received HTML. The API server is likely not running on the expected port.'
        : 'Expected JSON from the dashboard API but received an invalid response.',
      {
        status: response.status,
        code: 'INVALID_API_RESPONSE',
        payload: {
          contentType,
        },
        raw,
      },
    )
  }

  const payload = parsed

  if (!response.ok || payload?.success === false) {
    throw new DashboardApiError(
      payload?.error || payload?.message || `Request failed with status ${response.status}`,
      {
        status: response.status,
        code: payload?.code || payload?.error?.code,
        payload,
        raw,
      },
    )
  }

  return payload
}

export function getErrorPresentation(error, fallbackTitle = 'Something went wrong') {
  const payload = error?.payload || {}
  const message = toDisplayText(
    payload?.error ||
    payload?.message ||
    error?.message,
    'An unexpected error occurred.',
  )

  const details = []

  if (error?.status) details.push({ label: 'HTTP status', value: String(error.status) })
  if (error?.code) details.push({ label: 'Error code', value: String(error.code) })
  if (payload?.snapshot) details.push({ label: 'Snapshot', value: String(payload.snapshot) })
  if (payload?.expires_at) details.push({ label: 'Token expiry', value: String(payload.expires_at) })
  if (payload?.validation) details.push({ label: 'Validation', value: JSON.stringify(payload.validation, null, 2) })

  const raw = payload?.output || payload?.details || payload || error?.stack || error?.raw

  return {
    title: fallbackTitle,
    message,
    details,
    raw,
  }
}
