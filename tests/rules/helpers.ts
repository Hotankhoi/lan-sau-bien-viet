/**
 * Tiện ích chung cho test Security Rules (luồng G). Cần Firestore Emulator đang chạy:
 * `npm run test:rules` tự bật emulator (dự án demo-lan-sau) rồi chạy tests/rules/**.
 */
import { readFileSync } from 'node:fs';
import { assertFails, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import type { Firestore } from 'firebase/firestore';
import { EMULATOR } from '../../src/services/config';

export const RULES_TEXT = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');

export function makeEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: EMULATOR.projectId,
    firestore: { rules: RULES_TEXT, host: EMULATOR.firestoreHost, port: EMULATOR.firestorePort },
  });
}

/** rules-unit-testing trả Firestore bản compat; API modular dùng được trực tiếp với nó. */
const modular = (x: unknown) => x as Firestore;

/** giáo viên đăng nhập Google */
export const asTeacher = (env: RulesTestEnvironment, uid: string): Firestore => modular(env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com' } }).firestore());
/** học sinh (Anonymous Auth) */
export const asStudent = (env: RulesTestEnvironment, uid: string): Firestore => modular(env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' }, provider_id: 'anonymous' }).firestore());
/** chưa đăng nhập */
export const asNobody = (env: RulesTestEnvironment): Firestore => modular(env.unauthenticatedContext().firestore());

/** ghi thẳng dữ liệu, bỏ qua rules (để dựng tình huống) */
export async function seedRaw(env: RulesTestEnvironment, fn: (db: Firestore) => Promise<unknown>): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await fn(modular(ctx.firestore()));
  });
}

/** assertFails kèm nhãn để biết ca nào trong vòng lặp không bị từ chối */
export async function mustFail(p: Promise<unknown>, label: string): Promise<void> {
  try {
    await assertFails(p);
  } catch (e) {
    throw new Error(`${label}: ${(e as Error).message}`);
  }
}
