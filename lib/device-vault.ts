import { storageKey } from './storage'

// Loaded on demand by the standalone host. The lesson cannot open browser
// storage itself. Only authenticated ciphertext and non-identifying metadata
// are persisted. Never persist the PIN, the key, a thumbnail or a pupil ID.
const name = storageKey('personal-2027-v1')
const store = 'notebook',
  head = 'current'
const plain = new TextEncoder()
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n))
type Box = { iv: Uint8Array<ArrayBuffer>; cipher: ArrayBuffer }
type Version = Box & { at: number }
type Notebook = { v: 1; salt: Uint8Array<ArrayBuffer>; check: Box; id: string; items: Version[] }
type Session = { record: Notebook; key: CryptoKey }
const sizeLimit = 32 * 1024 * 1024

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>) {
  if (!/^[0-9]{6,12}$/.test(pin) || salt.byteLength !== 16) throw Error('code')
  const secret = await crypto.subtle.importKey('raw', plain.encode(pin), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt },
    secret,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}
const context = (kind: string) => plain.encode(name + '/' + kind)
async function seal(key: CryptoKey, kind: string, text: string): Promise<Box> {
  const data = plain.encode(text)
  if (data.length > sizeLimit) throw Error('size')
  const iv = random(12)
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: context(kind) }, key, data)
  return { iv, cipher }
}
async function read(key: CryptoKey, kind: string, box: Box) {
  if (box.iv.byteLength !== 12 || box.cipher.byteLength > sizeLimit + 16) throw Error('invalid')
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: box.iv, additionalData: context(kind) },
    key,
    box.cipher
  )
  return new TextDecoder('utf-8', { fatal: true }).decode(data)
}
async function item(key: CryptoKey, text: string, at: number): Promise<Version> {
  return { at, ...(await seal(key, 'work/' + at, text)) }
}
export async function newVault(pin: string, text: string, at: number): Promise<Session> {
  const salt = random(16),
    key = await derive(pin, salt)
  const record: Notebook = {
    v: 1,
    salt,
    check: await seal(key, 'check', '001'),
    id: crypto.randomUUID(),
    items: [await item(key, text, at)],
  }
  return { key, record }
}
export async function unlock(record: Notebook, pin: string): Promise<Session> {
  if (record.v !== 1 || !Array.isArray(record.items) || !record.items.length || record.items.length > 3)
    throw Error('invalid')
  const key = await derive(pin, record.salt)
  if ((await read(key, 'check', record.check)) !== '001') throw Error('code')
  return { key, record }
}
export function openVersion(record: Notebook, key: CryptoKey, i: number) {
  const page = record.items[i]
  return read(key, 'work/' + page.at, page)
}
export async function saveVersion(
  { record, key }: Session,
  text: string,
  at: number,
  preserve: boolean
): Promise<Notebook> {
  const history = preserve ? record.items.slice(0, 2) : record.items.slice(1)
  return { ...record, id: crypto.randomUUID(), items: [await item(key, text, at), ...history] }
}
export function checkHead(current: Notebook | undefined, expected: string | undefined) {
  if (current ? !expected || current.id !== expected : expected !== undefined) throw Error('conflict')
}

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1)
    let cancelled = false
    const timer = setTimeout(fail, 8000)
    function fail() {
      clearTimeout(timer)
      cancelled = true
      reject(Error('unavailable'))
    }
    open.onblocked = open.onerror = fail
    open.onupgradeneeded = () => {
      if (cancelled) {
        open.transaction?.abort()
        return
      }
      open.result.createObjectStore(store)
    }
    open.onsuccess = () => {
      clearTimeout(timer)
      if (cancelled) {
        open.result.close()
        return
      }
      open.result.onversionchange = () => open.result.close()
      resolve(open.result)
    }
  })
}
// Check the revision and replace the snapshot inside the SAME transaction.
// Crypto runs before opening it. Safari can auto-commit across async tasks.
// Resolve only after commit, never just on the request's success event.
async function access(change?: { expected?: string; next?: Notebook }): Promise<Notebook | undefined> {
  const db = await database()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, change ? 'readwrite' : 'readonly', { durability: change ? 'strict' : 'default' })
      const table = tx.objectStore(store),
        get = table.get(head)
      let current: Notebook | undefined, failure: unknown
      const timer = setTimeout(() => {
        try {
          tx.abort()
        } catch {
          /* already committed */
        }
      }, 10000)
      tx.onabort = () => {
        clearTimeout(timer)
        reject(failure || tx.error || Error('aborted'))
      }
      tx.oncomplete = () => {
        clearTimeout(timer)
        resolve(current)
      }
      get.onsuccess = () => {
        current = get.result
        if (!change) return
        try {
          checkHead(current, change.expected)
          if (change.next) table.put(change.next, head)
          else table.delete(head)
        } catch (e) {
          failure = e
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
export async function connect() {
  if (
    process.env.NEXT_PUBLIC_BASE_PATH ||
    !window.isSecureContext ||
    !globalThis.crypto?.subtle ||
    !globalThis.indexedDB ||
    window.top !== window
  )
    throw Error('unavailable')
  const current = await access()
  let session: Session | undefined
  return {
    existing: !!current,
    async create(pin: string, text: string) {
      if (session || current) throw Error('conflict')
      const next = await newVault(pin, text, Date.now())
      await access({ next: next.record })
      session = next
      // A best-effort request only. A browser can decline or the user can
      // still clear their site data. A downloadable backup remains available.
      try {
        void navigator.storage?.persist?.().catch(() => {})
      } catch {
        /* optional */
      }
    },
    async unlock(pin: string) {
      if (!current) throw Error('empty')
      session = await unlock(current, pin)
    },
    dates() {
      return session?.record.items.map((item) => item.at) ?? []
    },
    read(i = 0) {
      if (!session) throw Error('locked')
      return openVersion(session.record, session.key, i)
    },
    async write(text: string, preserve: boolean) {
      if (!session) throw Error('locked')
      const base = session,
        updated = await saveVersion(base, text, Date.now(), preserve)
      await access({ expected: base.record.id, next: updated })
      if (base === session) session = { key: base.key, record: updated }
    },
    async erase() {
      const expected = (session?.record || current)?.id
      if (!expected) throw Error('empty')
      await access({ expected })
      session = undefined
    },
    close() {
      session = undefined
    },
  }
}
