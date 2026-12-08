import test from 'node:test';
import assert from 'node:assert/strict';
import { filterClipboardItems, isPasswordManagerLike } from './clipboard';
import { ClipboardItem } from '../types/vayli';

const sampleItems: ClipboardItem[] = [
  {
    id: '1',
    kind: 'text',
    content: 'Studio hours: Mon-Fri 9:30 AM - 6:00 PM',
    sourceApp: 'Notes',
    copiedAt: 1000,
    pinned: true,
  },
  {
    id: '2',
    kind: 'text',
    content: '1password:my-vault-secret',
    sourceApp: '1Password',
    copiedAt: 3000,
    pinned: false,
  },
  {
    id: '3',
    kind: 'link',
    content: 'https://github.com/vayli-windows/notch',
    sourceApp: 'Edge',
    copiedAt: 2000,
    pinned: false,
  },
];

test('detects password manager secrets', () => {
  assert.equal(isPasswordManagerLike('anything', '1Password 8'), true);
  assert.equal(isPasswordManagerLike('otpauth://totp/demo', 'Browser'), true);
  assert.equal(isPasswordManagerLike('regular note', 'Notepad'), false);
});

test('filters out password manager entries when skipPasswords is true and keeps pinned first', () => {
  const filtered = filterClipboardItems(sampleItems, '', 'all', true);
  assert.equal(filtered.length, 2);
  assert.equal(filtered[0].id, '1');
  assert.equal(filtered[1].id, '3');
});

test('searches clipboard items by content or sourceApp', () => {
  const results = filterClipboardItems(sampleItems, 'github', 'all', true);
  assert.equal(results.length, 1);
  assert.equal(results[0].id, '3');
});
