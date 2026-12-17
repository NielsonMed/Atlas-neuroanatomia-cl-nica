#!/usr/bin/env node
/**
 * Gera public/modelo.glb a partir de assets-src/modelo.glb.b64.
 *
 * Por que o modelo é versionado em base64?
 * O primeiro push deste repositório foi feito por uma ferramenta que só
 * transporta arquivos de texto UTF-8, então o GLB binário (3,21 MB) entrou
 * codificado em texto. Este script decodifica antes do dev/build.
 *
 * Para migrar para Git LFS no futuro: commite public/modelo.glb via LFS,
 * apague assets-src/modelo.glb.b64 e este script, e ajuste o comando de
 * build no netlify.toml para apenas "npm run build".
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'assets-src', 'modelo.glb.b64')
const dest = join(root, 'public', 'modelo.glb')

const b64 = readFileSync(src, 'utf8').replace(/\s+/g, '')
const buf = Buffer.from(b64, 'base64')

if (buf.subarray(0, 4).toString('ascii') !== 'glTF') {
  console.error('decode-model: o conteúdo decodificado não é um GLB válido (magic glTF ausente).')
  process.exit(1)
}

mkdirSync(dirname(dest), { recursive: true })
writeFileSync(dest, buf)
console.log(`decode-model: public/modelo.glb gerado (${(buf.length / 1024 / 1024).toFixed(2)} MB)`)
