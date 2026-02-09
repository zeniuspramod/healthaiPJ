/**
 * Prisma schema parser
 */

import * as fs from 'fs';
import * as path from 'path';
import { FieldInfo } from './types';

const SENSITIVE_PATTERNS = ['aadhaar', 'abha', 'pan', 'password', 'secret', 'token'];

export function parsePrismaSchema(schemaName: string): FieldInfo[] {
  const schemaDir = 'packages/database/prisma/hospital/schema';
  
  const possibleFiles = [
    path.join(schemaDir, schemaName.toLowerCase() + '.prisma'),
    path.join(schemaDir, 'schema.prisma'),
  ];

  let schemaContent = '';
  for (const file of possibleFiles) {
    if (fs.existsSync(file)) {
      schemaContent = fs.readFileSync(file, 'utf-8');
      break;
    }
  }

  if (!schemaContent) {
    console.warn('⚠️  Schema not found for ' + schemaName + ', using defaults');
    return getDefaultFields();
  }

  const modelRegex = new RegExp('model\\s+' + schemaName + '\\s*\\{([^}]+)\\}', 'i');
  const match = schemaContent.match(modelRegex);

  if (!match) {
    console.warn('⚠️  Model ' + schemaName + ' not found, using defaults');
    return getDefaultFields();
  }

  const fields: FieldInfo[] = [];
  const lines = match[1].split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('@@')) continue;

    const fieldMatch = trimmed.match(/^(\w+)\s+(\w+)(\?)?/);
    if (!fieldMatch) continue;

    const [, name, prismaType, optional] = fieldMatch;
    
    if (['tenantId', 'createdAt', 'updatedAt', 'deletedAt'].includes(name)) continue;
    if (trimmed.includes('@relation')) continue;

    fields.push({
      name,
      type: prismaType,
      isOptional: !!optional,
      isUnique: trimmed.includes('@unique'),
      isId: trimmed.includes('@id'),
      isSensitive: SENSITIVE_PATTERNS.some(p => name.toLowerCase().includes(p)),
    });
  }

  return fields.length > 0 ? fields : getDefaultFields();
}

function getDefaultFields(): FieldInfo[] {
  return [
    { name: 'name', type: 'String', isOptional: false, isUnique: false, isId: false, isSensitive: false },
    { name: 'phone', type: 'String', isOptional: false, isUnique: true, isId: false, isSensitive: false },
    { name: 'email', type: 'String', isOptional: true, isUnique: false, isId: false, isSensitive: false },
    { name: 'isActive', type: 'Boolean', isOptional: false, isUnique: false, isId: false, isSensitive: false },
  ];
}
