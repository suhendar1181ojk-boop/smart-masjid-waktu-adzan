import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { calculateDailyPrayerTimes } from './prayer-times.ts';
import { createInitialSeedState } from './seed-data.ts';

function createGasSandbox() {
  const sheets = new Map<string, any[][]>();
  const cache = new Map<string, string>();
  const props = new Map<string, string>();
  let uuidCounter = 0;

  function makeSheet(name: string) {
    if (!sheets.has(name)) sheets.set(name, []);
    const getRows = () => sheets.get(name)!;
    return {
      getName: () => name,
      getLastRow: () => getRows().length,
      getLastColumn: () => {
        const rows = getRows();
        return rows.length ? rows[0].length : 0;
      },
      appendRow: (row: any[]) => {
        getRows().push([...row]);
      },
      deleteRow: (rowIndex1Based: number) => {
        getRows().splice(rowIndex1Based - 1, 1);
      },
      getRange: (row: number, col: number, numRows = 1, numCols = 1) => {
        const rangeObj = {
          getValues: () => {
            const rows = getRows();
            const out: any[][] = [];
            for (let r = 0; r < numRows; r++) {
              const src = rows[row - 1 + r] || [];
              const slice: any[] = [];
              for (let c = 0; c < numCols; c++) {
                slice.push(src[col - 1 + c] !== undefined ? src[col - 1 + c] : '');
              }
              out.push(slice);
            }
            return out;
          },
          setValues: (vals: any[][]) => {
            const rows = getRows();
            for (let r = 0; r < vals.length; r++) {
              if (!rows[row - 1 + r]) rows[row - 1 + r] = [];
              for (let c = 0; c < vals[r].length; c++) {
                rows[row - 1 + r][col - 1 + c] = vals[r][c];
              }
            }
            return rangeObj;
          },
          setFontWeight: () => rangeObj,
          setBackground: () => rangeObj,
          setFontColor: () => rangeObj,
        };
        return rangeObj;
      },
      getDataRange: () => ({
        getValues: () => getRows().map((r) => [...r]),
      }),
      setFrozenRows: () => {},
    };
  }

  const ss = {
    getId: () => 'MOCK_SS_ID',
    getUrl: () => 'https://docs.google.com/spreadsheets/d/MOCK_SS_ID',
    getSheetByName: (name: string) => (sheets.has(name) ? makeSheet(name) : null),
    insertSheet: (name: string) => makeSheet(name),
  };

  const sandbox: any = {
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    isFinite,
    isNaN,
    parseInt,
    parseFloat,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      openById: () => ss,
      create: () => ss,
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => props.get(k) ?? null,
        setProperty: (k: string, v: string) => { props.set(k, String(v)); },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cache.get(k) ?? null,
        put: (k: string, v: string) => { cache.set(k, String(v)); },
        remove: (k: string) => { cache.delete(k); },
        removeAll: (keys: string[]) => { keys.forEach((k) => cache.delete(k)); },
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: () => {},
        releaseLock: () => {},
      }),
    },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' },
      Permission: { VIEW: 'VIEW' },
      getFoldersByName: () => ({
        hasNext: () => false,
        next: () => null,
      }),
      createFolder: () => ({
        createFile: () => ({
          setSharing: () => {},
          getId: () => 'DRIVE_FILE_001',
        }),
      }),
      getFileById: () => ({
        setTrashed: () => {},
      }),
    },
    Utilities: {
      getUuid: () => {
        uuidCounter += 1;
        return `00000000-0000-4000-8000-${String(uuidCounter).padStart(12, '0')}`;
      },
      computeDigest: (_alg: string, input: string) => {
        const buf = crypto.createHash('sha256').update(input, 'utf8').digest();
        return Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
      },
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      base64Decode: (b64: string) => Array.from(Buffer.from(b64, 'base64')),
      newBlob: (bytes: number[], mimeType: string, name: string) => ({ bytes, mimeType, name }),
      formatDate: (date: Date, _tz: string, pattern: string) => {
        // Asia/Jakarta is fixed UTC+7 (no DST)
        const jkt = new Date(date.getTime() + 7 * 3600 * 1000);
        const yyyy = String(jkt.getUTCFullYear());
        const MM = String(jkt.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(jkt.getUTCDate()).padStart(2, '0');
        const HH = String(jkt.getUTCHours()).padStart(2, '0');
        const mm = String(jkt.getUTCMinutes()).padStart(2, '0');
        const ss = String(jkt.getUTCSeconds()).padStart(2, '0');
        return pattern
          .replace('yyyy', yyyy)
          .replace('MM', MM)
          .replace('dd', dd)
          .replace('HH', HH)
          .replace('mm', mm)
          .replace('ss', ss);
      },
    },
    HtmlService: {
      createTemplateFromFile: () => {
        const tpl: any = {
          evaluate: () => ({
            setTitle: function () { return this; },
            setXFrameOptionsMode: function () { return this; },
            addMetaTag: function () { return this; },
          }),
        };
        return tpl;
      },
      createHtmlOutputFromFile: () => ({ getContent: () => '' }),
      XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
    },
  };

  const code = fs.readFileSync(path.join(process.cwd(), 'gas/Code.gs'), 'utf8');
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'gas/Code.gs' });
  return { sandbox, sheets, cache };
}

test('GAS Code.gs parses, initializes 24 sheets, and is idempotent', () => {
  const { sandbox, sheets } = createGasSandbox();
  const res1 = sandbox.initializeDatabase();
  assert.equal(res1.ok, true);
  assert.equal(sheets.size, 24);
  const userCount1 = sheets.get('Users')!.length;
  assert.equal(userCount1, 8); // header + 7 seeded accounts

  sandbox.initializeDatabase();
  assert.equal(sheets.get('Users')!.length, userCount1); // idempotent
});

test('GAS auth, RBAC, and Dashboard guard for Operator TV / Pengurus', () => {
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();

  const badLogin = sandbox.authenticateUser('admin', 'wrongpass');
  assert.equal(badLogin.ok, false);

  const adminLogin = sandbox.authenticateUser('admin', 'NurulHidayah2026!');
  assert.equal(adminLogin.ok, true);
  const adminToken = adminLogin.session.token;
  assert.equal(sandbox.validateSession(adminToken).ok, true);

  const opLogin = sandbox.authenticateUser('operatortv', 'OperatorTV2026!');
  assert.equal(opLogin.ok, true);
  const opToken = opLogin.session.token;

  // Operator TV must be allowed on Dashboard without finance_read crashing!
  const opDash = sandbox.getDashboardData(opToken);
  assert.equal(opDash.canReadFinance, false);
  assert.equal(opDash.financeTotals, null);

  // Operator TV must be rejected on financial report & audit log
  assert.throws(() => sandbox.getFinancialReport(opToken), /Akses ditolak|ditolak/i);
  assert.throws(() => sandbox.getAuditLogs(opToken), /Akses ditolak|ditolak/i);

  // Super Admin has full finance & users access
  const adminDash = sandbox.getDashboardData(adminToken);
  assert.equal(adminDash.canReadFinance, true);
  assert.ok(adminDash.financeTotals.endingBalance > 0);
  const users = sandbox.getUsers(adminToken);
  assert.equal(users.length, 7);
  assert.equal(users[0].passwordHash, undefined);
});

test('GAS prayer calculation matches Next.js engine & preserves ihtiyat=0', () => {
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();

  const gasDefault = sandbox.calculatePrayerTimes(2026, 6, 15, sandbox.getPrayerSettings());
  const tsDefault = calculateDailyPrayerTimes(2026, 6, 15, createInitialSeedState().prayerSettings);
  assert.equal(gasDefault.Subuh, tsDefault.Subuh);
  assert.equal(gasDefault.Zuhur, tsDefault.Zuhur);
  assert.equal(gasDefault.Magrib, tsDefault.Magrib);

  const adminToken = sandbox.authenticateUser('admin', 'NurulHidayah2026!').session.token;
  sandbox.savePrayerSettings(adminToken, { ihtiyatMinutes: 0, method: 'Muhammadiyah' });
  const afterZero = sandbox.getPrayerSettings();
  assert.equal(afterZero.ihtiyatMinutes, 0);
  const gasZero = sandbox.calculatePrayerTimes(2026, 6, 15, afterZero);
  assert.notEqual(gasZero.Zuhur, gasDefault.Zuhur);
});

test('GAS iqomah manual override reflects in TV display payload and resets to auto', () => {
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;

  sandbox.setIqomahOverride(opToken, 'iqomah_countdown', 'Magrib', 240);
  const tv1 = sandbox.getTVDisplayData();
  assert.equal(tv1.countdown.nextPrayer.phase, 'iqomah_countdown');
  assert.equal(tv1.countdown.nextPrayer.prayer, 'Magrib');
  assert.ok(tv1.countdown.nextPrayer.remainingSec > 0 && tv1.countdown.nextPrayer.remainingSec <= 240);
  assert.ok(tv1.quotes.length >= 4);

  sandbox.setIqomahOverride(opToken, 'auto', '', 0);
  const tv2 = sandbox.getTVDisplayData();
  assert.notEqual(tv2.countdown.nextPrayer.phase, 'iqomah_now');
});

test('GAS finance workflow & CSV formula-injection guard', () => {
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const benToken = sandbox.authenticateUser('bendahara', 'Bendahara2026!').session.token;

  assert.throws(() => sandbox.saveIncome(benToken, { amount: 0, fund: 'Operasional', description: 'Invalid' }));
  const inc = sandbox.saveIncome(benToken, {
    date: '2026-12-26',
    category: 'Infak Harian',
    fund: 'Sosial',
    description: '=SUM(A1:A5) Uji Keamanan',
    amount: 500000,
  });
  assert.equal(inc.ok, true);
  assert.equal(inc.data.status, 'Menunggu');

  const ver = sandbox.verifyTransaction(benToken, 'income', inc.data.id, 'Terverifikasi');
  assert.equal(ver.data.status, 'Terverifikasi');

  const csvOut = sandbox.exportReport(benToken);
  assert.equal(csvOut.ok, true);
  assert.ok(csvOut.csv.includes("'=SUM(A1:A5) Uji Keamanan"));
});

test('Static parity across gas/Code.gs, gas/index.html, and gas/Scripts.html', () => {
  const codeGs = fs.readFileSync(path.join(process.cwd(), 'gas/Code.gs'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(process.cwd(), 'gas/index.html'), 'utf8');
  const scriptsHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Scripts.html'), 'utf8');

  // Strip <script> tags and check JS syntax parses cleanly
  const scriptBody = scriptsHtml.replace(/^\s*<script>\s*/, '').replace(/\s*<\/script>\s*$/, '');
  new vm.Script(scriptBody, { filename: 'gas/Scripts.html' });

  // Every function declared in Code.gs
  const gsFns = new Set([...codeGs.matchAll(/^function\s+([A-Za-z0-9_]+)\s*\(/gm)].map((m) => m[1]));
  const gasCalls = [...scriptsHtml.matchAll(/gasCall\('([A-Za-z0-9_]+)'/g)].map((m) => m[1]);
  assert.ok(gasCalls.length > 20);
  for (const fn of gasCalls) {
    assert.ok(gsFns.has(fn), `Missing backend function in Code.gs for gasCall('${fn}')`);
  }

  // Every token-requiring Code.gs function called from Scripts.html must pass APP.session.token or token variable
  const tokenProtected = [
    'getDashboardData', 'getFinancialReport', 'saveIncome', 'saveExpense', 'verifyTransaction',
    'exportReport', 'getInventory', 'saveInventory', 'getMaintenance', 'saveMaintenance',
    'getDocuments', 'saveDocument', 'getAuditLogs', 'getUsers', 'saveUser', 'savePrayerSettings',
    'saveIqomahSettings', 'setIqomahOverride', 'saveOfficer', 'deleteOfficer', 'saveDutySchedule',
    'toggleIslamicEventVerified', 'saveActivity', 'deleteActivity', 'saveAnnouncement', 'deleteAnnouncement',
    'saveMosqueSettings', 'changePassword',
  ];
  for (const callMatch of scriptsHtml.matchAll(/gasCall\('([A-Za-z0-9_]+)'(?:\s*,\s*([^,)]+))?/g)) {
    const [, fn, firstArg] = callMatch;
    if (tokenProtected.includes(fn)) {
      assert.ok(
        firstArg && firstArg.includes('token'),
        `Protected gasCall('${fn}') missing token argument (got: ${firstArg})`
      );
    }
  }

  // Every static el('id') in Scripts.html must exist as id="id" in index.html
  const htmlIds = new Set([...indexHtml.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const scriptIds = [...scriptsHtml.matchAll(/\bel\('([^']+)'\)/g)].map((m) => m[1]);
  for (const id of scriptIds) {
    assert.ok(htmlIds.has(id), `Missing DOM element id="${id}" in index.html`);
  }

  // Every inline handler in index.html must exist in Scripts.html
  const scriptFns = new Set([...scriptBody.matchAll(/^  function\s+([A-Za-z0-9_]+)\s*\(/gm)].map((m) => m[1]));
  for (const evMatch of indexHtml.matchAll(/\bon(?:click|submit|change)="([A-Za-z0-9_]+)\(/g)) {
    const fn = evMatch[1];
    assert.ok(scriptFns.has(fn), `Missing inline handler function ${fn}() in Scripts.html`);
  }

  // Zero alert() or confirm() calls in Scripts.html
  assert.equal(/\balert\s*\(/.test(scriptBody), false);
  assert.equal(/\bconfirm\s*\(/.test(scriptBody), false);
});

test('All 10 TV display themes are synced across Next.js and GAS files', async () => {
  const { TV_THEMES, TV_THEME_IDS } = await import('./tv-themes.ts');
  assert.equal(TV_THEMES.length, 10);
  assert.equal(new Set(TV_THEME_IDS).size, 10);

  const codeGs = fs.readFileSync(path.join(process.cwd(), 'gas/Code.gs'), 'utf8');
  const stylesHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Styles.html'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(process.cwd(), 'gas/index.html'), 'utf8');
  const scriptsHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Scripts.html'), 'utf8');

  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;

  for (const id of TV_THEME_IDS) {
    assert.ok(codeGs.includes(`'${id}'`), `Theme '${id}' missing in gas/Code.gs`);
    if (id !== 'emerald') {
      assert.ok(stylesHtml.includes(`.tv-shell.theme-${id}`), `Theme '.tv-shell.theme-${id}' missing in gas/Styles.html`);
    }
    assert.ok(indexHtml.includes(`<option value="${id}">`), `Theme option '${id}' missing in gas/index.html`);
    assert.ok(scriptsHtml.includes(`id: '${id}'`), `Theme '${id}' missing in gas/Scripts.html`);

    const saved = sandbox.saveMosqueSettings(opToken, { tvTheme: id });
    assert.equal(saved.ok, true);
    assert.equal(sandbox.getMosqueSettings().tvTheme, id);
  }
});

test('TV layouts, wallpaper slide modes, opacity=0, and Doa/Zikir data are synced across Next.js and GAS', async () => {
  const { TV_LAYOUT_IDS, TV_WALLPAPER_IDS, resolveWallpaperSequence } = await import('./tv-themes.ts');
  const { DOA_ITEMS, ZIKIR_PAGI_ITEMS, ZIKIR_PETANG_ITEMS, resolveRecommendedDoaZikirGroup } = await import('./doa-zikir-data.ts');

  assert.equal(TV_LAYOUT_IDS.length, 5);
  assert.equal(TV_WALLPAPER_IDS.length, 8);
  assert.equal(resolveWallpaperSequence('none').length, 0);
  assert.equal(resolveWallpaperSequence('slide').length, 5);
  assert.equal(resolveWallpaperSequence('dawn').length, 1);

  assert.ok(DOA_ITEMS.length >= 5);
  assert.ok(ZIKIR_PAGI_ITEMS.length >= 5);
  assert.ok(ZIKIR_PETANG_ITEMS.length >= 5);
  assert.equal(resolveRecommendedDoaZikirGroup(5), 'pagi');
  assert.equal(resolveRecommendedDoaZikirGroup(17), 'petang');
  assert.equal(resolveRecommendedDoaZikirGroup(13), 'doa');

  const stylesHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Styles.html'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(process.cwd(), 'gas/index.html'), 'utf8');
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;

  for (const layoutId of TV_LAYOUT_IDS) {
    assert.ok(indexHtml.includes(`<option value="${layoutId}">`), `Layout '${layoutId}' missing in gas/index.html`);
    if (layoutId === 'video_doa') {
      assert.ok(stylesHtml.includes('.tv-video-overlay'), `CSS for '.tv-video-overlay' missing in gas/Styles.html`);
    } else if (layoutId !== 'classic') {
      assert.ok(stylesHtml.includes(`.tv-shell.layout-${layoutId}`), `CSS for '.layout-${layoutId}' missing in gas/Styles.html`);
    }
    const saved = sandbox.saveMosqueSettings(opToken, { tvLayout: layoutId });
    assert.equal(saved.ok, true);
    assert.equal(sandbox.getMosqueSettings().tvLayout, layoutId);
  }

  for (const wpId of TV_WALLPAPER_IDS) {
    assert.ok(indexHtml.includes(`<option value="${wpId}">`), `Wallpaper '${wpId}' missing in gas/index.html`);
    if (wpId !== 'slide') {
      assert.ok(stylesHtml.includes(`.tv-wall-${wpId}`), `CSS for '.tv-wall-${wpId}' missing in gas/Styles.html`);
    }
    const saved = sandbox.saveMosqueSettings(opToken, { tvWallpaperMode: wpId });
    assert.equal(saved.ok, true);
    assert.equal(sandbox.getMosqueSettings().tvWallpaperMode, wpId);
  }

  sandbox.saveMosqueSettings(opToken, {
    tvWallpaperOpacity: 0,
    tvShowDailyDoa: false,
    tvDoaVideoEnabled: false,
    tvDoaVideoAutoPlay: false,
    tvDoaVideoShowLatin: false,
    tvDoaVideoVoice: 'Zephyr',
    tvDoaVideoCategory: 'pagi',
    tvDoaVideoDisplayMode: 'fullscreen_video',
    tvDoaVideoDurationSec: 30,
  });
  const afterZero = sandbox.getMosqueSettings();
  assert.equal(afterZero.tvWallpaperOpacity, 0);
  assert.equal(afterZero.tvShowDailyDoa, false);
  assert.equal(afterZero.tvDoaVideoEnabled, false);
  assert.equal(afterZero.tvDoaVideoAutoPlay, false);
  assert.equal(afterZero.tvDoaVideoShowLatin, false);
  assert.equal(afterZero.tvDoaVideoVoice, 'Zephyr');
  assert.equal(afterZero.tvDoaVideoCategory, 'pagi');
  assert.equal(afterZero.tvDoaVideoDisplayMode, 'fullscreen_video');
  assert.equal(afterZero.tvDoaVideoDurationSec, 30);

  const doaPayload = sandbox.getDoaZikirData();
  assert.ok(doaPayload.doa.length >= 5);
  assert.ok(doaPayload.pagi.length >= 4);
  assert.ok(doaPayload.petang.length >= 4);
  const tvData = sandbox.getTVDisplayData();
  assert.ok(tvData.dailyDoa.length >= 5);
  assert.ok(tvData.zikir.length >= 8);
});

test('All 5 alarm tones and alarm settings are synced across Next.js and GAS (preserving volume=0)', async () => {
  const { ALARM_TONE_IDS } = await import('./alarm-audio.ts');
  assert.equal(ALARM_TONE_IDS.length, 5);

  const codeGs = fs.readFileSync(path.join(process.cwd(), 'gas/Code.gs'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(process.cwd(), 'gas/index.html'), 'utf8');
  const scriptsHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Scripts.html'), 'utf8');

  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;

  for (const toneId of ALARM_TONE_IDS) {
    assert.ok(codeGs.includes(`'${toneId}'`), `Alarm tone '${toneId}' missing in gas/Code.gs`);
    assert.ok(indexHtml.includes(`<option value="${toneId}">`), `Alarm option '${toneId}' missing in gas/index.html`);
    if (toneId !== 'nasyid_lonceng') {
      assert.ok(scriptsHtml.includes(`'${toneId}'`), `Alarm synth branch '${toneId}' missing in gas/Scripts.html`);
    }
    const res = sandbox.saveIqomahSettings(opToken, {
      alarmTone: toneId,
      azanAlarmDurationSec: 15,
      iqomahAlarmDurationSec: 8,
    });
    assert.equal(res.ok, true);
    const loaded = sandbox.getIqomahSettings();
    assert.equal(loaded.alarmTone, toneId);
    assert.equal(loaded.azanAlarmDurationSec, 15);
    assert.equal(loaded.iqomahAlarmDurationSec, 8);
  }

  // Verify alarmVolume=0 and false booleans are strictly preserved
  sandbox.saveIqomahSettings(opToken, {
    alarmVolume: 0,
    alarmEnabled: false,
    iqomahCountdownBeep: false,
  });
  const muted = sandbox.getIqomahSettings();
  assert.equal(muted.alarmVolume, 0);
  assert.equal(muted.alarmEnabled, false);
  assert.equal(muted.iqomahCountdownBeep, false);
});

test('GAS custom wallpaper upload and delete persist cleanly and respect RBAC', () => {
  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;
  const benToken = sandbox.authenticateUser('bendahara', 'Bendahara2026!').session.token;

  const sampleDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  assert.throws(
    () => sandbox.uploadCustomWallpaper(benToken, { name: 'Forbidden', dataUrl: sampleDataUrl }),
    /Akses ditolak/i
  );
  assert.throws(
    () => sandbox.uploadCustomWallpaper(opToken, { name: 'Bad', dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }),
    /Format gambar tidak valid/i
  );

  const up = sandbox.uploadCustomWallpaper(opToken, { name: 'Halaman Masjid', dataUrl: sampleDataUrl });
  assert.equal(up.ok, true);
  assert.equal(up.wallList.length, 1);
  assert.equal(up.item.imageUrl, 'https://drive.google.com/uc?export=view&id=DRIVE_FILE_001');

  const afterSave = sandbox.getMosqueSettings();
  assert.equal(afterSave.tvCustomWallpapers.length, 1);
  assert.equal(afterSave.tvCustomWallpapers[0].name, 'Halaman Masjid');

  sandbox.saveMosqueSettings(opToken, {
    tvWallpaperMode: 'custom',
    tvCustomWallpaperActiveId: up.item.id,
  });
  const activeSettings = sandbox.getMosqueSettings();
  assert.equal(activeSettings.tvWallpaperMode, 'custom');
  assert.equal(activeSettings.tvCustomWallpaperActiveId, up.item.id);

  const del = sandbox.deleteCustomWallpaper(opToken, up.item.id);
  assert.equal(del.ok, true);
  assert.equal(del.wallList.length, 0);
  assert.equal(del.tvWallpaperMode, 'slide');
  assert.equal(del.tvCustomWallpaperActiveId, '');
});

test('GAS blankScreenDuringSholat defaults true, preserves false, and has blackout CSS', () => {
  const stylesHtml = fs.readFileSync(path.join(process.cwd(), 'gas/Styles.html'), 'utf8');
  assert.ok(stylesHtml.includes('.tv-phase-overlay.mode-blackout'));
  assert.ok(stylesHtml.includes('#000000'));

  const { sandbox } = createGasSandbox();
  sandbox.initializeDatabase();
  const opToken = sandbox.authenticateUser('operatortv', 'OperatorTV2026!').session.token;

  assert.equal(sandbox.getIqomahSettings().blankScreenDuringSholat, true);
  sandbox.saveIqomahSettings(opToken, { blankScreenDuringSholat: false });
  assert.equal(sandbox.getIqomahSettings().blankScreenDuringSholat, false);
  sandbox.saveIqomahSettings(opToken, { blankScreenDuringSholat: true });
  assert.equal(sandbox.getIqomahSettings().blankScreenDuringSholat, true);
});
