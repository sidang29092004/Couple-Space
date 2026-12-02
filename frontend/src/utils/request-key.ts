export function createRequestKey(): string {
  return window.crypto.randomUUID()
}
