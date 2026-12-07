import { buildPath, buildQuery, buildUrl, pathParamNames, splitPath } from '../path';

describe('splitPath', () => {
  it('splits the query hint into keys and fixed values', () => {
    expect(splitPath('/calendar?from=&to=&studentId=')).toEqual({
      basePath: '/calendar',
      queryKeys: ['from', 'to', 'studentId'],
      fixedQuery: {},
    });
    expect(splitPath('/assessments/{id}/export?format=csv')).toEqual({
      basePath: '/assessments/{id}/export',
      queryKeys: ['format'],
      fixedQuery: { format: 'csv' },
    });
    expect(splitPath('/help')).toEqual({ basePath: '/help', queryKeys: [], fixedQuery: {} });
  });

  it('lists path params in order', () => {
    expect(pathParamNames('/classes/{classId}/lessons/{date}/{period}')).toEqual(['classId', 'date', 'period']);
  });
});

describe('buildPath', () => {
  it('fills params and drops the query hint', () => {
    expect(buildPath('/students/{studentId}/grades/{subjectId}?termId=', { studentId: 's1', subjectId: 'math' })).toBe(
      '/students/s1/grades/math',
    );
  });

  it('accepts numbers', () => {
    expect(buildPath('/classes/{classId}/lessons/{date}/{period}', { classId: 'c', date: '2026-11-16', period: 3 })).toBe(
      '/classes/c/lessons/2026-11-16/3',
    );
  });

  it('URI-encodes values (slashes, Arabic, spaces)', () => {
    expect(buildPath('/files/{fileId}', { fileId: 'a/b c' })).toBe('/files/a%2Fb%20c');
    expect(buildPath('/files/{fileId}', { fileId: 'عمر' })).toBe(`/files/${encodeURIComponent('عمر')}`);
  });

  it('throws on a missing or empty param', () => {
    expect(() => buildPath('/files/{fileId}', {})).toThrow(/missing path param "fileId"/);
    expect(() => buildPath('/files/{fileId}', { fileId: '' })).toThrow(/missing path param/);
  });

  it('throws on a leftover brace', () => {
    expect(() => buildPath('/files/{fileId', {})).toThrow(/unresolved placeholder/);
  });
});

describe('buildQuery', () => {
  it('drops undefined and null, keeps false and 0', () => {
    expect(
      buildQuery('/announcements?studentId=&mine=&page=&pageSize=', {
        studentId: undefined,
        mine: false,
        page: 0,
        pageSize: null,
      }),
    ).toBe('?mine=false&page=0');
  });

  it('returns an empty string when nothing is left', () => {
    expect(buildQuery('/badges?studentId=', { studentId: undefined })).toBe('');
    expect(buildQuery('/help')).toBe('');
  });

  it('encodes keys and values', () => {
    expect(buildQuery('/x?q=', { q: 'a&b=c' })).toBe('?q=a%26b%3Dc');
  });

  it('always sends fixed hint values and never lets callers override them', () => {
    expect(buildQuery('/assessments/{id}/export?format=csv', { format: 'pdf' })).toBe('?format=csv');
  });

  it('warns in dev about keys outside the hint', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(buildQuery('/badges?studentId=', { other: 1 })).toBe('?other=1');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"other"'));
    warn.mockRestore();
  });
});

describe('buildUrl', () => {
  it('joins path and query', () => {
    expect(buildUrl('/students/{studentId}/homework?termId=', { studentId: 's1' }, { termId: 't1' })).toBe(
      '/students/s1/homework?termId=t1',
    );
  });
});
