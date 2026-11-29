/**
 * Mã vào lớp và id ngẫu nhiên (mục 6.2) – hàm thuần, dùng chung cho mọi backend và giao diện.
 * Mã vào lớp: 6 ký tự từ JOIN_CODE_ALPHABET (không có 0/O, 1/I/L để đọc to trong lớp không nhầm).
 */
import { CLASS_ID_MIN_LEN, JOIN_CODE_ALPHABET, JOIN_CODE_LEN } from './types';

/**
 * Chuẩn hóa mã học sinh gõ: viết hoa, bỏ khoảng trắng và gạch nối.
 * Không đoán ký tự dễ nhầm: 0/O/1/I/L không có trong bảng chữ → bị bỏ, mã thiếu ký tự và bị báo "mã không đúng".
 */
export function normalizeJoinCode(s: unknown): string {
  if (typeof s !== 'string') return '';
  return s
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[\s\-_.]+/g, '')
    .split('')
    .filter((c) => JOIN_CODE_ALPHABET.includes(c))
    .join('')
    .slice(0, JOIN_CODE_LEN);
}

export function isValidJoinCode(s: unknown): s is string {
  return typeof s === 'string' && s.length === JOIN_CODE_LEN && [...s].every((c) => JOIN_CODE_ALPHABET.includes(c));
}

/** Sinh mã vào lớp từ hàm ngẫu nhiên [0,1). */
export function generateJoinCode(rand: () => number): string {
  let out = '';
  for (let i = 0; i < JOIN_CODE_LEN; i++) out += JOIN_CODE_ALPHABET[Math.floor(rand() * JOIN_CODE_ALPHABET.length) % JOIN_CODE_ALPHABET.length];
  return out;
}

const ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** Id ngẫu nhiên kiểu id tự sinh của Firestore (mặc định 20 ký tự). */
export function randomId(rand: () => number, len: number = CLASS_ID_MIN_LEN): string {
  let out = '';
  for (let i = 0; i < len; i++) out += ID_ALPHABET[Math.floor(rand() * ID_ALPHABET.length) % ID_ALPHABET.length];
  return out;
}

/** Hiện mã cho dễ đọc: "K7M 2QX" */
export function formatJoinCode(code: string): string {
  return code.length === JOIN_CODE_LEN ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** Hàm ngẫu nhiên dùng crypto của trình duyệt/Node, dùng khi tạo lớp thật. */
export function cryptoRand(): number {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.getRandomValues) {
    const a = new Uint32Array(1);
    c.getRandomValues(a);
    return a[0] / 2 ** 32;
  }
  return Math.random();
}
