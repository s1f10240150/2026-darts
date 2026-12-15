import { buildScoreboard, FORM_SHEET_NAME, parseFormResponseRows, ScoreboardView } from './scoreboard-data';

function cellValue(value: unknown): unknown {
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    if ('result' in value) return (value as { result: unknown }).result;
    if ('text' in value) return (value as { text: unknown }).text;
    if ('richText' in value) {
      const parts = (value as { richText: { text: string }[] }).richText;
      return parts.map(part => part.text).join('');
    }
  }
  return value;
}

export async function readScoreboardWorkbook(file: File): Promise<ScoreboardView> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('拡張子 .xlsx のファイルを選んでください。');
  if (file.size > 20 * 1024 * 1024) throw new Error('20 MB 以下のExcelファイルを選んでください。');

  // 読込画面でだけ大きなExcelJSをロードし、投影画面には含めない。
  const { Workbook } = await import('exceljs');
  const workbook = new Workbook();
  const bytes = new Uint8Array(await file.arrayBuffer());
  await workbook.xlsx.load(bytes as Parameters<typeof workbook.xlsx.load>[0]);
  const sheet = workbook.getWorksheet(FORM_SHEET_NAME);
  if (!sheet) throw new Error(`「${FORM_SHEET_NAME}」シートが見つかりません。`);

  const rows: unknown[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    rows[rowNumber - 1] = Array.from({ length: sheet.columnCount }, (_, index) => cellValue(row.getCell(index + 1).value));
  });
  return buildScoreboard(parseFormResponseRows(rows));
}
