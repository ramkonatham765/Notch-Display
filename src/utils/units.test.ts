import test from 'node:test';
import assert from 'node:assert/strict';
import { convertUnit, formatConvertedValue } from './units';

test('converts currency USD to INR accurately', () => {
  const result = convertUnit(249, 'currency', 'USD', 'INR');
  assert.ok(result > 20000 && result < 22000);
});

test('converts length feet to centimetres accurately', () => {
  const cm = convertUnit(6, 'length', 'ft', 'cm');
  assert.equal(Number(cm.toFixed(2)), 182.88);
});

test('converts temperature C to F and K correctly', () => {
  assert.equal(convertUnit(0, 'temperature', 'C', 'F'), 32);
  assert.equal(convertUnit(100, 'temperature', 'C', 'F'), 212);
  assert.equal(convertUnit(0, 'temperature', 'C', 'K'), 273.15);
});

test('formats large and small numbers cleanly', () => {
  assert.equal(formatConvertedValue(21077.85), '21,077.85');
  assert.equal(formatConvertedValue(0.123456), '0.1235');
});
