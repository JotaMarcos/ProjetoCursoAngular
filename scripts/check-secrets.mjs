#!/usr/bin/env node
// Impede que um segredo do .env local (senhas, chaves, tokens) entre num commit.
// Compara o conteúdo preparado para o commit, e a mensagem, com os valores dos arquivos .env.
// Nunca imprime o valor encontrado: só o nome da variável e o arquivo.
//
// Uso:
//   node scripts/check-secrets.mjs --staged          arquivos preparados (gancho pre-commit)
//   node scripts/check-secrets.mjs --message <arq>   mensagem do commit (gancho commit-msg)
//   node scripts/check-secrets.mjs --tracked         todos os arquivos versionados
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const ENV_FILES = ['.env', 'master-bareh-server/.env'];
const SECRET_NAME = /PASSWORD|SECRET|TOKEN|_KEY$|^DATABASE_URL$/;
const MIN_LENGTH = 8;

function secrets() {
  const found = new Map();
  for (const file of ENV_FILES) {
    const path = join(root, file);
    if (!existsSync(path)) {
      continue;
    }
    for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
      const match = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!match || !SECRET_NAME.test(match[1])) {
        continue;
      }
      const value = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
      // Valores de exemplo ("troque-...") e curtos demais dariam falso alarme.
      if (value.length >= MIN_LENGTH && !value.startsWith('troque')) {
        found.set(value, match[1]);
      }
    }
  }
  return found;
}

const git = args => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 });

function sources(mode, arg) {
  if (mode === '--message') {
    return [[`mensagem do commit`, readFileSync(arg)]];
  }
  const names = mode === '--tracked'
    ? git(['ls-files', '-z']).toString('utf8').split('\0')
    : git(['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR']).toString('utf8').split('\0');
  return names.filter(Boolean).map(name => [name, () => (mode === '--tracked' ? readFileSync(join(root, name)) : git(['show', `:${name}`]))]);
}

const [mode = '--staged', arg] = process.argv.slice(2);
if (!['--staged', '--message', '--tracked'].includes(mode)) {
  console.error('Uso: node scripts/check-secrets.mjs [--staged | --message <arquivo> | --tracked]');
  process.exit(2);
}
const values = secrets();
if (values.size === 0) {
  process.exit(0);
}

const leaks = [];
for (const [name, read] of sources(mode, arg)) {
  let content;
  try {
    content = typeof read === 'function' ? read() : read;
  } catch {
    continue;
  }
  if (content.includes(0)) {
    continue; // arquivo binário
  }
  const text = content.toString('utf8');
  for (const [value, variable] of values) {
    if (text.includes(value)) {
      leaks.push(`  ${variable} em ${name}`);
    }
  }
}

if (leaks.length > 0) {
  console.error('Commit bloqueado: valor secreto do .env encontrado (o valor não é mostrado).');
  console.error(leaks.join('\n'));
  console.error('Troque pelo nome da variável ou por um valor fictício. Senha real nunca em teste: o repositório é público.');
  process.exit(1);
}
