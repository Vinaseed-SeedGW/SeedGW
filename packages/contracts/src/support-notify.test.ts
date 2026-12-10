import { describe, expect, it } from 'vitest';
import {
  buildSupportEmail,
  phoneHref,
  resolveSupportNotify,
  saveSupportNotifyInput,
  splitEmailList,
  supportEmailKey,
} from './support-notify';
import { createSupportRequestInput, supportTitleFromBody } from './support';

describe('dia chi nhan email bao loi', () => {
  it('tach dau phay, cham phay, xuong dong, bo trung', () => {
    expect(splitEmailList(' A@x.vn, b@x.vn;\nA@x.vn ,, ')).toEqual(['a@x.vn', 'b@x.vn']);
  });

  it('bao loi dia chi sai va link Zalo sai', () => {
    const blank = { emails: '', zaloLink: '', phone: '', contactEmail: '' };
    expect(saveSupportNotifyInput.safeParse({ ...blank, emails: 'a@x.vn, sai' }).success).toBe(
      false,
    );
    expect(
      saveSupportNotifyInput.safeParse({ ...blank, zaloLink: 'http://zalo.me/0900' }).success,
    ).toBe(false);
    const ok = saveSupportNotifyInput.parse({
      ...blank,
      emails: 'a@x.vn',
      zaloLink: 'https://zalo.me/0900000000',
    });
    expect(ok.emails).toEqual(['a@x.vn']);
  });

  it('so dien thoai va email lien he tren trang Ho tro', () => {
    const blank = { emails: '', zaloLink: '', phone: '', contactEmail: '' };
    const ok = saveSupportNotifyInput.parse({
      ...blank,
      phone: '0243 123 4567',
      contactEmail: ' CDS@Vinaseed.vn ',
    });
    expect([ok.phone, ok.contactEmail]).toEqual(['0243 123 4567', 'cds@vinaseed.vn']);
    expect(saveSupportNotifyInput.safeParse({ ...blank, phone: '123' }).success).toBe(false);
    expect(saveSupportNotifyInput.safeParse({ ...blank, phone: '09a1234567' }).success).toBe(false);
    expect(saveSupportNotifyInput.safeParse({ ...blank, contactEmail: 'sai' }).success).toBe(false);
    expect(phoneHref('0243 123.4567')).toBe('tel:02431234567');
  });

  it('gia tri luu hong thi coi nhu chua dat, gia tri cu chua co so dien thoai van doc duoc', () => {
    expect(resolveSupportNotify({ emails: ['sai'] })).toEqual({
      emails: [],
      zaloLink: '',
      phone: '',
      contactEmail: '',
    });
    expect(resolveSupportNotify({ emails: ['a@x.vn'], zaloLink: '' })).toEqual({
      emails: ['a@x.vn'],
      zaloLink: '',
      phone: '',
      contactEmail: '',
    });
  });
});

describe('noi dung email bao loi', () => {
  const facts = {
    kind: 'CREATED' as const,
    code: 'HT-2026-00012',
    requesterCode: 'NV001',
    requesterName: 'Nguyễn <b>A</b>',
    orgUnitName: null,
    createdAt: '09/12/2026 08:30',
    page: '/kinh-doanh/check-in',
    body: 'x'.repeat(800),
    escalationNote: null,
    link: 'https://seedgw.vn/quan-tri/ho-tro/HT-2026-00012',
  };

  it('cat noi dung 500 ky tu, thoat HTML, co link', () => {
    const mail = buildSupportEmail(facts);
    expect(mail.subject).toBe('[SeedGW] Yêu cầu hỗ trợ mới HT-2026-00012');
    expect(mail.text).toContain(`${'x'.repeat(497)}...`);
    expect(mail.text).not.toContain('x'.repeat(498));
    expect(mail.html).toContain('Nguyễn &lt;b&gt;A&lt;/b&gt; (NV001)');
    expect(mail.text).toContain(facts.link);
  });

  it('khoa chong gui trung theo ma phieu', () => {
    expect(supportEmailKey('CREATED', 'HT-2026-00012')).toBe('support-created-HT-2026-00012');
    expect(supportEmailKey('ESCALATED', 'HT-2026-00012')).not.toBe(
      supportEmailKey('CREATED', 'HT-2026-00012'),
    );
  });
});

describe('form bao loi rut gon', () => {
  it('chi can noi dung, tieu de lay dong dau', () => {
    const parsed = createSupportRequestInput.parse({
      clientId: '7f0c1f5e-4a43-4b1a-9a2e-2f5d4a1b0c11',
      body: '\n  Không lưu được check-in ở đại lý  \nchi tiết',
    });
    expect(parsed.type).toBe('BUG');
    expect(parsed.title).toBe('Không lưu được check-in ở đại lý');
  });

  it('tieu de dai thi cat, qua ngan thi dung Bao loi', () => {
    expect(supportTitleFromBody('a'.repeat(100))).toHaveLength(80);
    expect(supportTitleFromBody('ok')).toBe('Yêu cầu hỗ trợ');
  });
});
