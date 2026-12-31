#!/usr/bin/env node
/**
 * Index of the TypeScript functions, read from the source on every run: there
 * is no file to keep up to date. Look here before writing a new helper.
 *
 *   node scripts/function-index.mjs                 exported functions
 *   node scripts/function-index.mjs arch path       only those that mention a word
 *   node scripts/function-index.mjs --library       only the shared places (LIBRARY)
 *   node scripts/function-index.mjs --all           private ones too
 *   node scripts/function-index.mjs --same-name     names defined in several files
 *   node scripts/function-index.mjs --verbs         first words of the names, counted
 *
 * It lists top-level functions, not class methods or functions inside others.
 * Words are searched in the name, the comment and the path.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";
import ts from "typescript";

const SOURCES = ["shared", "design-system", "fighter", "game"];

/** Where a function used by several modules lives. */
const LIBRARY = ["shared/", "game/scene/svg.ts", "game/rooms/parts/"];

const print = (text) => process.stdout.write(`${text}\n`);

// `| head` closes the pipe before the end: that is not an error.
process.stdout.on("error", (error) => {
  if (error.code !== "EPIPE") throw error;
  process.exit(0);
});

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

/** Tracked and new files, without the ignored ones. */
function sourceFiles() {
  const listed = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...SOURCES],
    { encoding: "utf8" },
  );
  return listed
    .split("\0")
    .filter((file) => /\.ts$/.test(file) && !/\.(d|stories|test|spec)\.ts$/.test(file))
    .filter((file) => existsSync(file));
}

/** First sentence of the comment above a statement, or an empty string. */
function summary(statement) {
  const comment = ts.getJSDocCommentsAndTags(statement).find(ts.isJSDoc)?.comment;
  const text = oneLine(ts.getTextOfJSDocComment(comment) ?? "");
  return /^.*?\.(?=\s+\p{Lu}|$)/u.exec(text)?.[0] ?? text;
}

/** The functions a top-level statement declares, as `[name, node]`. */
function declared(statement) {
  if (ts.isFunctionDeclaration(statement) && statement.name) {
    return [[statement.name.text, statement]];
  }
  if (!ts.isVariableStatement(statement)) return [];
  return statement.declarationList.declarations
    .filter(({ initializer }) => {
      return (
        initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
      );
    })
    .map(({ name, initializer }) => [name.getText(), initializer]);
}

function functionsIn(file) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  // `export { a, b }` exports what is declared without the keyword.
  const listed = new Set(
    source.statements
      .filter((s) => ts.isExportDeclaration(s) && !s.moduleSpecifier && s.exportClause?.elements)
      .flatMap((s) => s.exportClause.elements.map((e) => (e.propertyName ?? e.name).text)),
  );
  return source.statements.flatMap((statement) => {
    const keyword = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    return declared(statement).map(([name, node]) => {
      const parameters = node.parameters.map((p) => oneLine(p.getText())).join(", ");
      const result = node.type ? `: ${oneLine(node.type.getText())}` : "";
      return {
        file,
        line: source.getLineAndCharacterOfPosition(statement.getStart()).line + 1,
        name,
        signature: `${name}(${parameters})${result}`,
        summary: summary(statement),
        exported: Boolean(keyword) || listed.has(name),
      };
    });
  });
}

function printIndex(functions) {
  let file = "";
  for (const fn of functions) {
    if (fn.file !== file) print(`\n${fn.file}`);
    file = fn.file;
    const scope = fn.exported ? "" : "(private) ";
    print(`  ${fn.line}: ${scope}${fn.signature}${fn.summary ? ` — ${fn.summary}` : ""}`);
  }
  print(`\n${functions.length} functions`);
}

function printSameName(functions) {
  // `Map.groupBy` needs Node 21, the project supports Node 20.
  const groups = new Map();
  for (const fn of functions) groups.set(fn.name, [...(groups.get(fn.name) ?? []), fn]);
  const repeated = [...groups].filter(([, group]) => new Set(group.map((f) => f.file)).size > 1);
  repeated.sort(([a, first], [b, second]) => second.length - first.length || a.localeCompare(b));
  for (const [name, group] of repeated) {
    print(`\n${name} (${group.length})`);
    for (const fn of group) print(`  ${fn.file}:${fn.line}  ${fn.signature}`);
  }
  print(`\n${repeated.length} names in several files`);
}

function printVerbs(functions) {
  const counts = new Map();
  for (const { name } of functions) {
    const word = /^[a-z]+/.exec(name)?.[0] ?? name;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const sorted = [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  print(sorted.map(([word, count]) => `${word} ${count}`).join("\n"));
}

const { values: options, positionals: words } = parseArgs({
  allowPositionals: true,
  options: {
    all: { type: "boolean" },
    library: { type: "boolean" },
    "same-name": { type: "boolean" },
    verbs: { type: "boolean" },
  },
});

// A name repeated in two files is nearly always private: look at all of them.
const withPrivate = options.all || options["same-name"] || options.verbs;
const wanted = words.map((word) => word.toLowerCase());
const functions = sourceFiles()
  .filter((file) => !options.library || LIBRARY.some((place) => file.startsWith(place)))
  .flatMap(functionsIn)
  .filter((fn) => withPrivate || fn.exported)
  .filter((fn) => {
    const text = `${fn.file} ${fn.name} ${fn.summary}`.toLowerCase();
    return wanted.length === 0 || wanted.some((word) => text.includes(word));
  });

if (options["same-name"]) printSameName(functions);
else if (options.verbs) printVerbs(functions);
else printIndex(functions);
