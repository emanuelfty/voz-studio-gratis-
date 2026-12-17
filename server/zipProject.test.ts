import test from 'node:test';
import assert from 'node:assert/strict';
import { createZipBuffer, shouldIncludeProjectPath } from './zipProject.ts';

test('shouldIncludeProjectPath excludes secrets, build artifacts, node_modules, and reference media', () => {
  assert.equal(shouldIncludeProjectPath('package.json'), true);
  assert.equal(shouldIncludeProjectPath('src/App.tsx'), true);
  assert.equal(shouldIncludeProjectPath('VozLocal.bat'), true);
  assert.equal(shouldIncludeProjectPath('.env'), false);
  assert.equal(shouldIncludeProjectPath('node_modules/react/index.js'), false);
  assert.equal(shouldIncludeProjectPath('dist/index.html'), false);
  assert.equal(shouldIncludeProjectPath('public/assets/aistudio/sample.mp3'), false);
});

test('createZipBuffer emits valid PK local, central directory, and EOCD headers', () => {
  const zip = createZipBuffer([
    { name: 'VozLocal/hello.txt', data: Buffer.from('Hola VozLocal mundo', 'utf8') },
    { name: 'VozLocal/run.command', data: Buffer.from('#!/bin/bash\necho ok\n', 'utf8'), executable: true },
  ]);

  // Starts with Local File Header signature PK\x03\x04
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  // Ends with EOCD signature PK\x05\x06 at offset length - 22
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
  // Total entries count in EOCD = 2
  assert.equal(zip.readUInt16LE(zip.length - 12), 2);
});
