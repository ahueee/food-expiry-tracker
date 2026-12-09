/**
 * 用實拍照片驗證辨識準確度。
 *
 *   eval/photos/     放照片（jpg / png / heic）
 *   eval/labels.csv  每行：檔名,品名,正確到期日(YYYY-MM-DD；照片上沒有日期就留空)
 *                    同一商品拍兩張時，檔名用 + 連起來：milk-front.jpg+milk-date.jpg
 *
 *   ANTHROPIC_API_KEY=... npm run eval
 */
import Anthropic from '@anthropic-ai/sdk';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { todayISO } from '../src/lib/dates.ts';
import { interpret, readImages, type ImageInput } from '../src/lib/recognize.ts';

const DIR = 'eval/photos';
const tmp = mkdtempSync(join(tmpdir(), 'eval-'));

// 和 App 一樣縮到長邊 1600px（macOS 內建 sips）
function load(file: string): ImageInput {
  const out = join(tmp, file.replace(extname(file), '.jpg'));
  execFileSync('sips', ['-Z', '1600', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', join(DIR, file), '--out', out], { stdio: 'ignore' });
  return { base64: readFileSync(out).toString('base64'), mediaType: 'image/jpeg' };
}

const PRICE_IN = 4 / 1e6;
const PRICE_OUT = 20 / 1e6;
const TWD = 32;

async function main() {
  const rows = readFileSync('eval/labels.csv', 'utf8').split('\n').map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').map((x) => x.trim()));
  const client = new Anthropic();
  const today = todayISO();

  let dateOk = 0, dateWrong = 0, dateMissed = 0, noDateOk = 0, noDateCount = 0, nameOk = 0, firstShot = 0;
  let cost = 0, totalMs = 0;
  const lines: string[] = [];

  for (const [files, name, expected] of rows) {
    const list = files.split('+');
    if (!list.every((f) => existsSync(join(DIR, f)))) {
      lines.push(`跳過 ${files}（找不到檔案）`);
      continue;
    }
    const images = list.map(load);
    const t0 = Date.now();
    // 先只給第一張，模擬「拍一次」；缺東西才加第二張
    let { reading, usage } = await readImages(client, images.slice(0, 1));
    let r = interpret(reading, today);
    cost += usage.input_tokens * PRICE_IN + usage.output_tokens * PRICE_OUT;
    let shots = 1;
    if (r.need && images.length > 1) {
      ({ reading, usage } = await readImages(client, images));
      r = interpret(reading, today);
      cost += usage.input_tokens * PRICE_IN + usage.output_tokens * PRICE_OUT;
      shots = 2;
    }
    const ms = Date.now() - t0;
    totalMs += ms;
    if (shots === 1 && !r.need) firstShot++;

    let verdict: string;
    if (!expected) {
      noDateCount++;
      if (r.expiry) verdict = `✗ 沒日期卻讀出 ${r.expiry}`;
      else { noDateOk++; verdict = '✓ 正確判斷沒日期'; }
    } else if (r.expiry === expected) {
      dateOk++;
      verdict = '✓';
    } else if (r.expiry) {
      dateWrong++;
      verdict = `✗ 讀錯 ${r.expiry}（正確 ${expected}）原文「${reading.date_text}」`;
    } else {
      dateMissed++;
      verdict = `△ 沒讀到（正確 ${expected}）`;
    }
    const nm = !!r.name && (r.name.includes(name) || name.includes(r.name));
    if (nm) nameOk++;
    lines.push(`${verdict}  ${files}  品名「${r.name}」${nm ? '' : `≠「${name}」`}  ${shots} 張 ${(ms / 1000).toFixed(1)}s${r.uncertain ? ' 月日不確定' : ''}`);
  }

  const withDate = dateOk + dateWrong + dateMissed;
  const total = withDate + noDateCount;
  console.log(lines.join('\n'));
  console.log('\n──────── 結果 ────────');
  console.log(`樣本 ${total}（有日期 ${withDate}、沒日期 ${noDateCount}）`);
  if (withDate) {
    console.log(`日期完全正確   ${dateOk}/${withDate} = ${((100 * dateOk) / withDate).toFixed(0)}%`);
    console.log(`讀錯（最危險） ${dateWrong}/${withDate} = ${((100 * dateWrong) / withDate).toFixed(0)}%`);
    console.log(`沒讀到（會請你補拍或手動） ${dateMissed}/${withDate}`);
  }
  if (noDateCount) console.log(`沒日期判斷正確 ${noDateOk}/${noDateCount}`);
  if (total) {
    console.log(`品名正確 ${nameOk}/${total}`);
    console.log(`拍一張就完成 ${firstShot}/${total}`);
    console.log(`平均耗時 ${(totalMs / total / 1000).toFixed(1)} 秒；每件約 NT$${((cost / total) * TWD).toFixed(2)}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
