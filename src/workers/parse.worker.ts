/// <reference lib="webworker" />
import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';
import { parseRows, type Row } from '../engine/parse';
import { generateSample } from '../engine/sample';

export type WorkerIn = { kind: 'file'; file: File; locale: string } | { kind: 'sample'; year: number };
export type WorkerOut =
  | { type: 'progress'; rows: number; titles: string[] }
  | { type: 'done'; result: ReturnType<typeof parseRows> }
  | { type: 'error'; code: string; message: string };

const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m);

async function readText(file: File): Promise<string> {
  const isZip = /\.zip$/i.test(file.name) || file.type.includes('zip');
  if (!isZip) return file.text();
  const buf = new Uint8Array(await file.arrayBuffer());
  const files = unzipSync(buf, {
    filter: (f) => /viewingactivity\.csv$/i.test(f.name) || /viewinghistory.*\.csv$/i.test(f.name),
  });
  const name = Object.keys(files).sort((a) => (/viewingactivity/i.test(a) ? -1 : 1))[0];
  if (!name) throw Object.assign(new Error('No ViewingActivity.csv inside that zip.'), { code: 'BNG-410' });
  return strFromU8(files[name]);
}

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  try {
    const msg = e.data;
    if (msg.kind === 'sample') {
      const { rows, headers } = generateSample(msg.year);
      post({ type: 'progress', rows: rows.length, titles: rows.slice(0, 60).map((r) => String(r.Title ?? '')) });
      post({ type: 'done', result: parseRows(rows, headers) });
      return;
    }
    const text = (await readText(msg.file)).replace(/^﻿/, '');
    const rows: Row[] = [];
    let headers: string[] = [];
    await new Promise<void>((resolve, reject) => {
      Papa.parse<Row>(text, {
        header: true,
        skipEmptyLines: true,
        chunkSize: 1024 * 256,
        chunk: (res: Papa.ParseResult<Row>) => {
          if (!headers.length) headers = res.meta.fields ?? [];
          for (const row of res.data) rows.push(row);
          const titles = res.data.slice(0, 40).map((r: Row) => String(r.Title ?? r.title ?? '')).filter(Boolean);
          post({ type: 'progress', rows: rows.length, titles });
        },
        complete: () => resolve(),
        error: (err: Error) => reject(err),
      });
    });
    if (!rows.length) throw Object.assign(new Error('That file is empty.'), { code: 'BNG-204' });
    const result = parseRows(rows, headers, { locale: msg.locale });
    if (!result.plays.length) throw Object.assign(new Error('No viewing activity found.'), { code: 'BNG-204' });
    post({ type: 'done', result });
  } catch (err) {
    const e2 = err as Error & { code?: string };
    const code = e2.code ?? (e2.message === 'BNG-404' ? 'BNG-404' : 'BNG-500');
    post({
      type: 'error',
      code,
      message: code === 'BNG-404' ? 'That file doesn’t look like a viewing history.' : e2.message || 'Something went wrong reading that file.',
    });
  }
};
