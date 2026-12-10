import type { DemoRoot } from '../domain/types/demo';
export type LoadResult = { kind: 'missing' } | { kind: 'valid'; root: DemoRoot } | { kind: 'unusable'; reason: string };
export interface StoragePort { load(): LoadResult; save(root: DemoRoot): { ok: true } | { ok: false; reason: string }; }
