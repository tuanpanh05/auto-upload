import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type { ChromeStatus } from '@shared/types';
import { logger } from './logger';

function getStandardWindowsChromePaths(): string[] {
  const candidates: string[] = [];
  const localAppData = process.env.LOCALAPPDATA;
  const programFiles = process.env.PROGRAMFILES;
  const programFilesX86 = process.env['PROGRAMFILES(X86)'];

  if (localAppData) {
    candidates.push(path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }
  if (programFiles) {
    candidates.push(path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }
  if (programFilesX86) {
    candidates.push(path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }

  return candidates;
}

export function isValidChromeExecutablePath(candidatePath: string): boolean {
  try {
    const normalized = path.resolve(candidatePath.trim());
    const baseName = path.basename(normalized).toLowerCase();
    if (baseName !== 'chrome.exe') {
      return false;
    }
    const stat = fs.statSync(normalized);
    return stat.isFile();
  } catch {
    return false;
  }
}

export function detectChrome(customPath?: string): ChromeStatus {
  if (customPath && customPath.trim().length > 0) {
    const resolved = path.resolve(customPath.trim());
    if (isValidChromeExecutablePath(resolved)) {
      return {
        available: true,
        executablePath: resolved,
        source: 'custom',
        message: 'Đã tìm thấy Google Chrome từ đường dẫn cấu hình.',
      };
    }
    return {
      available: false,
      executablePath: null,
      source: 'none',
      message: 'Đường dẫn Google Chrome tùy chỉnh không hợp lệ hoặc không phải tệp chrome.exe.',
    };
  }

  for (const candidate of getStandardWindowsChromePaths()) {
    if (isValidChromeExecutablePath(candidate)) {
      return {
        available: true,
        executablePath: candidate,
        source: 'system',
        message: 'Đã phát hiện Google Chrome trên hệ thống Windows.',
      };
    }
  }

  return {
    available: false,
    executablePath: null,
    source: 'none',
    message:
      'Không tìm thấy Google Chrome trên hệ thống. Vui lòng cài đặt Google Chrome hoặc cấu hình đường dẫn chrome.exe trong Settings.',
  };
}

export function validateExternalHttpUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Chỉ cho phép mở URL với giao thức http:// hoặc https://');
  }
  return parsed.toString();
}

export function openUrlInChrome(
  rawUrl: string,
  customPath?: string
): { opened: boolean; executablePath: string } {
  const safeUrl = validateExternalHttpUrl(rawUrl);
  const status = detectChrome(customPath);

  if (!status.available || !status.executablePath) {
    throw new Error(status.message);
  }

  // Spawn Chrome directly without shell interpolation and without arbitrary arguments
  const child = spawn(status.executablePath, [safeUrl], {
    detached: true,
    stdio: 'ignore',
    windowsHide: false,
    shell: false,
  });

  child.unref();

  logger.info('ChromeService', 'Launched external URL in Google Chrome', {
    executablePath: status.executablePath,
    host: new URL(safeUrl).host,
  });

  return {
    opened: true,
    executablePath: status.executablePath,
  };
}
