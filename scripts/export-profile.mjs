#!/usr/bin/env node
/**
 * Exporta el perfil servido por la API (SQL Server en producción) al seed
 * backend/src/data/profile.json, para homologar el JSON sin migración.
 *
 * Uso:
 *   npm run export:profile
 *   npm run export:profile -- --url https://rjpacheco.tail972651.ts.net
 *   PROFILE_API_URL=https://rjpacheco.tail972651.ts.net npm run export:profile
 *   npm run export:profile -- --check        (solo reporta, no escribe)
 *   npm run export:profile -- --out ruta.json
 *
 * Limitación del endpoint público GET /api/profile: filtra elementos con
 * visible=false y omite pdfCertifications, visits y userIds. Para no perder
 * datos, esos campos y los elementos ocultos se preservan desde el
 * profile.json actual y el script avisa cuántos preservó. Si un elemento
 * oculto se borró en SQL, seguirá en el JSON hasta borrarlo a mano.
 */
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const COLLECTIONS = [
  "academic",
  "skills",
  "experience",
  "projects",
  "certifications",
  "achievements",
  "sections",
];
const TOP_LEVEL_ORDER = [
  "personal",
  "bio",
  "academic",
  "skills",
  "experience",
  "projects",
  "certifications",
  "achievements",
  "sections",
  "pdfCertifications",
  "visits",
  "userIds",
  "editVersion",
];

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const defaultOut = path.join(repoRoot, "backend", "src", "data", "profile.json");

const parseArgs = (argv) => {
  const args = { check: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check") args.check = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--url") args.url = argv[++i];
    else if (arg === "--out") args.out = argv[++i];
    else throw new Error(`Argumento no reconocido: ${arg}`);
  }
  if ((args.url !== undefined && !args.url) || (args.out !== undefined && !args.out)) {
    throw new Error("Falta el valor de --url o --out.");
  }
  return args;
};

const profileUrl = (raw) => {
  const base = (raw || "http://localhost:3000").replace(/\/+$/, "");
  return base.endsWith("/api/profile") ? base : `${base}/api/profile`;
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

const validateProfile = (profile, url) => {
  if (!isObject(profile)) throw new Error(`La respuesta de ${url} no es un objeto de perfil.`);
  for (const key of ["personal", "bio"]) {
    if (!isObject(profile[key])) throw new Error(`La respuesta no contiene el objeto "${key}".`);
  }
  for (const collection of COLLECTIONS) {
    if (!Array.isArray(profile[collection])) {
      throw new Error(`La colección "${collection}" no viene como arreglo en la respuesta.`);
    }
    for (const item of profile[collection]) {
      if (!isObject(item) || typeof item.id !== "string" || !item.id) {
        throw new Error(`Un elemento de "${collection}" no trae id válido.`);
      }
    }
  }
};

const readExisting = async (outPath) => {
  try {
    return JSON.parse(await readFile(outPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error(`No se pudo leer el JSON actual (${outPath}): ${error.message}`);
  }
};

/** Reincorpora lo que el endpoint público no expone, desde el seed actual. */
const mergePreserved = (exported, existing) => {
  const preserved = { hidden: 0, fields: [] };
  if (!existing) {
    if (!Array.isArray(exported.pdfCertifications)) exported.pdfCertifications = [];
    if (!Number.isInteger(exported.visits)) exported.visits = 0;
    if (!Array.isArray(exported.userIds)) exported.userIds = [];
    return preserved;
  }

  for (const collection of COLLECTIONS) {
    const exportedIds = new Set(exported[collection].map((item) => item.id));
    const hidden = (Array.isArray(existing[collection]) ? existing[collection] : []).filter(
      (item) => isObject(item) && item.visible === false && !exportedIds.has(item.id),
    );
    if (hidden.length) {
      exported[collection] = [...exported[collection], ...hidden].sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0),
      );
      preserved.hidden += hidden.length;
    }
  }

  for (const field of ["pdfCertifications", "visits", "userIds", "editVersion"]) {
    if (exported[field] === undefined && existing[field] !== undefined) {
      exported[field] = existing[field];
      preserved.fields.push(field);
    }
  }
  if (!Array.isArray(exported.pdfCertifications)) exported.pdfCertifications = [];
  if (!Number.isInteger(exported.visits)) exported.visits = 0;
  if (!Array.isArray(exported.userIds)) exported.userIds = [];
  return preserved;
};

const orderProfile = (profile) => {
  const ordered = {};
  for (const key of TOP_LEVEL_ORDER) {
    if (profile[key] !== undefined) ordered[key] = profile[key];
  }
  for (const key of Object.keys(profile)) {
    if (!(key in ordered)) ordered[key] = profile[key];
  }
  // references se deriva en el frontend desde skillIds; no se persiste.
  if (Array.isArray(ordered.skills)) {
    ordered.skills = ordered.skills.map(({ references, ...skill }) => skill);
  }
  return ordered;
};

const displayPath = (target) => {
  const relative = path.relative(repoRoot, target);
  return relative.startsWith("..") ? target : relative;
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Uso: npm run export:profile -- [--url <base>] [--out <ruta>] [--check]");
    return;
  }
  const url = profileUrl(args.url || process.env.PROFILE_API_URL);
  const outPath = args.out ? path.resolve(args.out) : defaultOut;

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  } catch (error) {
    throw new Error(`No respondió ${url} (${error.message}). ¿Está levantado el backend?`);
  }
  if (!response.ok) throw new Error(`${url} respondió HTTP ${response.status}.`);
  const exported = await response.json().catch(() => {
    throw new Error(`La respuesta de ${url} no es JSON válido.`);
  });
  validateProfile(exported, url);

  const existing = await readExisting(outPath);
  const preserved = mergePreserved(exported, existing);
  const profile = orderProfile(exported);
  const text = `${JSON.stringify(profile, null, 2)}\n`;

  const counts = COLLECTIONS.map((c) => `${c}: ${profile[c].length}`).join(" · ");
  console.log(`Perfil desde ${url}`);
  console.log(`Conteos — ${counts} · pdfCertifications: ${profile.pdfCertifications.length}`);
  if (preserved.hidden || preserved.fields.length) {
    console.log(
      `Preservado del JSON actual (el endpoint público no lo expone): ` +
        `${preserved.hidden} elemento(s) oculto(s)` +
        (preserved.fields.length ? `, campos ${preserved.fields.join(", ")}` : "") +
        ".",
    );
  }

  const currentText = existing ? `${JSON.stringify(existing, null, 2)}\n` : null;
  if (currentText === text) {
    console.log("Sin cambios: el seed ya está homologado.");
    return;
  }
  if (args.check) {
    console.log(`--check: ${displayPath(outPath)} cambiaría; no se escribió nada.`);
    return;
  }
  const tmpPath = `${outPath}.tmp-${process.pid}`;
  await writeFile(tmpPath, text, "utf8");
  await rename(tmpPath, outPath);
  console.log(`Actualizado ${displayPath(outPath)}. Revisa el diff antes de commitear.`);
};

main().catch((error) => {
  console.error(`No se exportó el perfil: ${error.message}`);
  process.exitCode = 1;
});
