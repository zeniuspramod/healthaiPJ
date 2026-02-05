/**
 * Shared types for domain generators
 */

export interface FieldInfo {
  name: string;
  type: string;
  isOptional: boolean;
  isUnique: boolean;
  isId: boolean;
  isSensitive: boolean;
}

export interface GeneratorConfig {
  name: string;
  pluralName: string;
  pascalName: string;
  upperName: string;
  camelName: string;
  schemaName: string;
  fields: FieldInfo[];
}

export const FILE_LIMITS = {
  contract: 200,
  errors: 150,
  repository: 250,
  service: 300,
  apiRoute: 150,
  list: 250,
  form: 300,
  modal: 200,
  hook: 100,
};
