import { describe, expect, it } from 'vitest';
import { resolveApiBase } from './api';

describe('resolveApiBase', () => {
  it('uses the same-origin API route by default in production', () => {
    expect(resolveApiBase(undefined, true)).toBe('/api/v1');
  });

  it('replaces localhost URLs with the same-origin route in production', () => {
    expect(resolveApiBase('http://localhost:4000/api/v1', true)).toBe('/api/v1');
  });

  it('keeps localhost as the development default', () => {
    expect(resolveApiBase(undefined, false)).toBe('http://localhost:4000/api/v1');
  });

  it('preserves a configured non-local API URL', () => {
    expect(resolveApiBase('https://api.example.com/api/v1/', true)).toBe(
      'https://api.example.com/api/v1',
    );
  });
});
