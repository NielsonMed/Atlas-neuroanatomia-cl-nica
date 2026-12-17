#!/usr/bin/env node
/**
 * Gera public/<sistema>.glb a partir de assets-src/<sistema>.glb.b64
 * (encefalo, medula-snp, vasos-meninges, ossos, sentidos).
 *
 * Por que os modelos são versionados em base64?
 * O push deste repositório é feito por uma ferramenta que só transporta
 * arquivos de texto UTF-8, então os GLBs binários (9,74 MB no total)
 * entram codificados em texto. Este script decodifica antes do dev/build.
 *
 * Para migrar para Git LFS no futuro: commite public/*.glb via LFS, apague
 * assets-src/*.glb.b64 e este script, e ajuste o comando de build no
 * netlify.toml para apenas "npm run build".
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SISTEMAS = ['encefalo', 'medula-snp', 'vasos-meninges', 'ossos', 'sentidos']

mkdirSync(join(root, 'public'), { recursive: true })
for (const sistema of SISTEMAS) {
  const src = join(root, 'assets-src', `${sistema}.glb.b64`)
  const dest = join(root, 'public', `${sistema}.glb`)
  if (!existsSync(src)) {
    console.error(`decode-model: falta ${src}`)
    process.exit(1)
  }
  const buf = Buffer.from(readFileSync(src, 'utf8').replace(/\s+/g, ''), 'base64')
  if (buf.subarray(0, 4).toString('ascii') !== 'glTF') {
    console.error(`decode-model: ${sistema} decodificado não é um GLB válido (magic glTF ausente).`)
    process.exit(1)
  }
  writeFileSync(dest, buf)
  console.log(`decode-model: public/${sistema}.glb gerado (${(buf.length / 1024 / 1024).toFixed(2)} MB)`)
}
