import test from 'node:test';
import assert from 'node:assert/strict';
import { SCHOOLS, DEFAULT_ANNOUNCEMENTS } from '../data/schools';
import {
  computeAdminKpis,
  filterSchoolsAlphabetically,
  findSchoolByTan,
  formatFileSize,
  isValidPdfHeader,
  isValidTanFormat,
  normalizeTan,
  stripWhitespace,
  validateNewPassword,
  verifyCaptcha,
} from './tdsLogic';

test('contains strictly the 77 registered Tamil Nadu schools sorted A-Z with valid unique TANs and no dummy data', () => {
  assert.equal(SCHOOLS.length, 77);
  assert.equal(SCHOOLS[0].name, 'ALAMBADI ADW');
  assert.equal(SCHOOLS[0].tan, 'CHEG10301E');
  assert.equal(SCHOOLS[76].name, 'ZAMIN PERAIYUR GHS');
  assert.equal(SCHOOLS[76].tan, 'CHEG11923C');
  assert.equal(SCHOOLS.some((s) => s.tan === 'CHEB01001A'), false);

  const tans = new Set<string>();
  const names = new Set<string>();

  for (let i = 0; i < SCHOOLS.length; i++) {
    const school = SCHOOLS[i];
    assert.equal(isValidTanFormat(school.tan), true, `Invalid TAN: ${school.tan}`);
    assert.equal(school.tan.length, 10);
    assert.equal(tans.has(school.tan), false, `Duplicate TAN: ${school.tan}`);
    assert.equal(names.has(school.name.toLowerCase()), false, `Duplicate name: ${school.name}`);
    tans.add(school.tan);
    names.add(school.name.toLowerCase());

    if (i > 0) {
      const cmp = SCHOOLS[i - 1].name.localeCompare(school.name, 'en', { sensitivity: 'base' });
      assert.ok(cmp < 0, `Not sorted A-Z: "${SCHOOLS[i - 1].name}" vs "${school.name}"`);
    }
  }
});

test('default announcements match the 6 required entries', () => {
  assert.equal(DEFAULT_ANNOUNCEMENTS.length, 6);
  assert.equal(DEFAULT_ANNOUNCEMENTS[0].text, 'Available Form 16 Fy 2024-25');
  assert.equal(DEFAULT_ANNOUNCEMENTS[0].badge, 'Form 16');
  assert.equal(DEFAULT_ANNOUNCEMENTS[1].text, 'Available Form 16 Fy 2025-26');
  assert.equal(DEFAULT_ANNOUNCEMENTS[1].badge, 'Form 16');
  assert.equal(DEFAULT_ANNOUNCEMENTS[2].badge, undefined);
  assert.equal(DEFAULT_ANNOUNCEMENTS[5].text, 'Q4 Last date May-31');
});

test('whitespace stripping and case-insensitive TAN matching', () => {
  assert.equal(stripWhitespace('  Ar ul  '), 'Arul');
  assert.equal(normalizeTan(' cheg 10301e '), 'CHEG10301E');
  const found = findSchoolByTan(SCHOOLS, ' cheg10301e ');
  assert.equal(found?.name, 'ALAMBADI ADW');
  assert.equal(findSchoolByTan(SCHOOLS, 'CHEB01001A'), undefined);
});

test('CAPTCHA verification is case-insensitive and ignores accidental spaces', () => {
  assert.equal(verifyCaptcha('AB3K9P', ' ab3k9p '), true);
  assert.equal(verifyCaptcha('AB3K9P', 'AB3K9Q'), false);
  assert.equal(verifyCaptcha('AB3K9P', ''), false);
});

test('password change validation enforces length, mismatch, and difference from own TAN', () => {
  assert.ok(validateNewPassword('12345', '12345', 'CHEG10301E'));
  assert.ok(validateNewPassword('CHEG10301E', 'CHEG10301E', 'CHEG10301E'));
  assert.ok(validateNewPassword('cheg10301e', 'cheg10301e', 'CHEG10301E'));
  assert.ok(validateNewPassword('Secure99', 'Secure98', 'CHEG10301E'));
  assert.equal(validateNewPassword('Secure99', 'Secure99', 'CHEG10301E'), null);
});

test('filterSchoolsAlphabetically filters by school name or TAN', () => {
  const byTan = filterSchoolsAlphabetically(SCHOOLS, 'chec07968c');
  assert.equal(byTan.length, 1);
  assert.equal(byTan[0].name, 'CEO OFFICE PBLR');

  const byName = filterSchoolsAlphabetically(SCHOOLS, 'perambalur');
  assert.ok(byName.length >= 4);
});

test('computeAdminKpis counts updated passwords, filed 24Q, and issued Form 16', () => {
  const kpis = computeAdminKpis({
    totalSchools: 77,
    passwordStatus: { CHEG10301E: true, CHEG04256A: false, CHEC07968C: true },
    status24Q: {
      CHEG10301E: { 'FY 2026–27': { Q1: { filed: true, files: [] } } },
      CHEG04256A: { 'FY 2026–27': { Q1: { filed: false, files: [] }, Q2: { filed: true, files: [] } } },
    },
    statusForm16: {
      CHEG10301E: { 'FY 2025–26': { issued: true, partA: null, partB: null } },
      CHEC07968C: { 'FY 2025–26': { issued: true, partA: null, partB: null } },
    },
    activeFy24Q: 'FY 2026–27',
    activeQuarter: 'Q1',
    activeFyForm16: 'FY 2025–26',
  });
  assert.deepEqual(kpis, {
    totalSchools: 77,
    passwordsUpdated: 2,
    filed24Q: 1,
    issuedForm16: 2,
  });
});

test('isValidPdfHeader verifies %PDF- magic bytes and formatFileSize formats cleanly', () => {
  assert.equal(isValidPdfHeader(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])), true);
  assert.equal(isValidPdfHeader(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])), false);
  assert.equal(formatFileSize(500), '500 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.00 MB');
});
