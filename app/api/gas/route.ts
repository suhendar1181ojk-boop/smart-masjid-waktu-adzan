import { NextResponse } from 'next/server';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function GET() {
  try {
    const base = path.join(process.cwd(), 'gas');
    const [codeGs, indexHtml, stylesHtml, scriptsHtml, guideMd] = await Promise.all([
      readFile(path.join(base, 'Code.gs'), 'utf8'),
      readFile(path.join(base, 'index.html'), 'utf8'),
      readFile(path.join(base, 'Styles.html'), 'utf8'),
      readFile(path.join(base, 'Scripts.html'), 'utf8'),
      readFile(path.join(base, 'PANDUAN.md'), 'utf8'),
    ]);

    return NextResponse.json({
      files: {
        'Code.gs': codeGs,
        'index.html': indexHtml,
        'Styles.html': stylesHtml,
        'Scripts.html': scriptsHtml,
        'PANDUAN.md': guideMd,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal membaca file Google Apps Script.' },
      { status: 500 }
    );
  }
}
