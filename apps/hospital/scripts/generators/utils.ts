/**
 * Utility functions for generators
 */

import * as fs from 'fs';
import * as path from 'path';

export function toPascalCase(str: string): string {
  return str
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

export function toCamelCase(str: string): string {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
}

export function toUpperSnake(str: string): string {
  return str.toUpperCase().replace(/-/g, '_');
}

export function writeFile(filePath: string, content: string, maxLines: number): boolean {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(filePath)) {
    console.log('  ⏭️  Skipped: ' + filePath + ' (exists)');
    return false;
  }

  const lines = content.split('\n').length;
  const status = lines <= maxLines ? '✅' : '⚠️';
  
  fs.writeFileSync(filePath, content);
  console.log('  ' + status + ' Created: ' + filePath + ' (' + lines + '/' + maxLines + ' lines)');
  return true;
}

export function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}
