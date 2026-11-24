/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cross-platform Gradle wrapper entry point for `npm run apk:build`.
 * Windows shells cannot execute `./gradlew`; they need `gradlew.bat`.
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function resolveGradleWrapper(platform = process.platform) {
  const androidDir = join(PROJECT_ROOT, 'android');
  const wrapper = platform === 'win32' ? 'gradlew.bat' : 'gradlew';
  return { androidDir, command: join(androidDir, wrapper) };
}

export function runGradle(args = ['assembleDebug'], platform = process.platform) {
  const { androidDir, command } = resolveGradleWrapper(platform);
  if (!existsSync(command)) {
    throw new Error(`Gradle wrapper not found: ${command}`);
  }

  // On Windows the project path contains spaces and parentheses, so a plain
  // `spawn(..., { shell: true })` is parsed by cmd.exe and breaks at `(`.
  // Pass an explicitly quoted command line to cmd.exe instead: the outer quote
  // pair protects the entire line, the inner pair protects the wrapper path.
  const result =
    platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/c', `"\"${command}\" ${args.join(' ')}"`], {
          cwd: androidDir,
          stdio: 'inherit',
          windowsVerbatimArguments: true,
        })
      : spawnSync(command, args, { cwd: androidDir, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

const entry = process.argv[1] ? resolve(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  process.exitCode = runGradle(process.argv.slice(2));
}
