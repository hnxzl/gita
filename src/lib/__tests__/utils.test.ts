import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatDate, formatDateTime, cn } from '../utils';

describe('Utility Functions', () => {
  describe('formatCurrency', () => {
    it('formats positive numbers correctly', () => {
      // en-US locale outputs "Rp 50,000" with space and comma
      expect(formatCurrency(50000)).toBe('Rp 50,000');
      expect(formatCurrency(1500000)).toBe('Rp 1,500,000');
      expect(formatCurrency(2500000000)).toBe('Rp 2,500,000,000');
    });

    it('handles zero', () => {
      expect(formatCurrency(0)).toBe('Rp 0');
    });

    it('handles negative numbers', () => {
      expect(formatCurrency(-50000)).toBe('-Rp 50,000');
    });

    it('handles decimal numbers', () => {
      expect(formatCurrency(50000.5)).toBe('Rp 50,001');
    });
  });

  describe('formatNumber', () => {
    it('formats numbers with thousand separators', () => {
      // en-US uses comma
      expect(formatNumber(1000)).toBe('1,000');
      expect(formatNumber(1000000)).toBe('1,000,000');
      expect(formatNumber(1234567)).toBe('1,234,567');
    });

    it('handles small numbers', () => {
      expect(formatNumber(50)).toBe('50');
      expect(formatNumber(999)).toBe('999');
    });

    it('handles zero', () => {
      expect(formatNumber(0)).toBe('0');
    });
  });

  describe('formatDate', () => {
    it('formats ISO date strings', () => {
      // en-US locale outputs "Jun 15, 2026"
      expect(formatDate('2026-06-15')).toBe('Jun 15, 2026');
      expect(formatDate('2026-01-01')).toBe('Jan 1, 2026');
      expect(formatDate('2026-12-31')).toBe('Dec 31, 2026');
    });

    it('handles date with time', () => {
      expect(formatDate('2026-06-15T14:30:00Z')).toBe('Jun 15, 2026');
    });
  });

  describe('formatDateTime', () => {
    it('formats ISO datetime strings', () => {
      const result = formatDateTime('2026-06-15T14:30:00Z');
      // en-US format with hour12: false outputs "Jun 15, 2026, 21:30"
      expect(result).toMatch(/Jun 15, 2026, 21:30/);
    });
  });

  describe('cn (classnames)', () => {
    it('joins class names', () => {
      expect(cn('a', 'b', 'c')).toBe('a b c');
    });

    it('handles conditional classes', () => {
      expect(cn('base', true && 'active', false && 'hidden')).toBe('base active');
    });

    it('handles undefined and null', () => {
      expect(cn('base', undefined, null, 'end')).toBe('base end');
    });
  });
});