#!/usr/bin/env node
/**
 * Chạy Firebase CLI (emulator) với Java đã cài trên máy, không cần sửa PATH của Windows.
 *   node scripts/firebase/emu.mjs exec "<lệnh>"   → bật emulator Auth + Firestore, chạy lệnh, rồi tắt
 *   node scripts/firebase/emu.mjs start            → bật emulator và giữ chạy (Ctrl+C để tắt)
 * Dự án "demo-lan-sau": tiền tố "demo-" = chỉ chạy trên máy, không cần (và không chạm tới) project Firebase thật.
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const env = { ...process.env };
function findJava() {
  if (env.JAVA_HOME && fs.existsSync(path.join(env.JAVA_HOME, 'bin'))) return env.JAVA_HOME;
  const roots = ['C:/Program Files/Microsoft', 'C:/Program Files/Java', 'C:/Program Files/Eclipse Adoptium', '/usr/lib/jvm'];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    const jdk = fs
      .readdirSync(r)
      .filter((d) => /jdk|openjdk|temurin/i.test(d))
      .sort()
      .reverse()[0];
    if (jdk) return path.join(r, jdk);
  }
  return null;
}
const javaHome = findJava();
if (javaHome) {
  env.JAVA_HOME = javaHome;
  // Windows ghi biến là "Path"; giữ đúng tên đang có để tiến trình con không thấy hai biến PATH
  const key = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  env[key] = path.join(javaHome, 'bin') + path.delimiter + (env[key] ?? '');
}

// gọi thẳng file chạy của firebase-tools bằng node (không qua shell → tham số có dấu cách/ngoặc kép giữ nguyên)
const bin = path.join(path.dirname(require.resolve('firebase-tools/package.json')), 'lib', 'bin', 'firebase.js');
const [cmd = 'exec', ...rest] = process.argv.slice(2);
const args = [bin, 'emulators:' + cmd, '--only', 'auth,firestore', '--project', 'demo-lan-sau', ...rest];
const r = spawnSync(process.execPath, args, { stdio: 'inherit', env });
process.exit(r.status ?? 1);
