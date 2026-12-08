import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('src')
const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared']
const files = fs.readdirSync(root, { recursive: true })
  .filter(file => /\.(ts|tsx)$/.test(file))
  .map(file => path.join(root, file))
const graph = new Map()
const errors = []
for (const file of files) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  const origin = path.relative(root, file).split(path.sep)
  const dependencies = []
  function check(node) {
    let literal
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) literal = node.moduleSpecifier
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) literal = node.arguments[0]
    if (literal && ts.isStringLiteral(literal)) {
      const specifier = literal.text
      const target = specifier.startsWith('@/') ? path.join(root, specifier.slice(2))
        : specifier.startsWith('.') ? path.resolve(path.dirname(file), specifier) : null
      if (target) {
        const destination = path.relative(root, target).split(path.sep)
        const fromLayer = layers.indexOf(origin[0]), toLayer = layers.indexOf(destination[0])
        const sameSlice = origin[0] === destination[0] && origin[1] === destination[1]
        const unsliced = ['app', 'shared'].includes(origin[0])
        const violation = fromLayer >= 0 && (toLayer < fromLayer ||
          (toLayer === fromLayer && !unsliced && !sameSlice))
        const deepImport = toLayer >= 0 && !['app', 'shared'].includes(destination[0]) &&
          !sameSlice && destination.length > 2 && destination[2] !== 'index'
        if (violation || deepImport) errors.push(`${path.relative(root, file)} -> ${specifier}: ${violation ? 'layer/slice boundary' : 'use slice public API'}`)
        const resolved = [target, `${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts')]
          .find(candidate => files.includes(candidate))
        if (resolved) dependencies.push(resolved)
      }
    }
    ts.forEachChild(node, check)
  }
  check(source)
  graph.set(file, dependencies)
}
const visiting = new Set(), visited = new Set()
function visit(file, trail = []) {
  if (visiting.has(file)) { errors.push(`Import cycle: ${[...trail, file].map(f => path.relative(root, f)).join(' -> ')}`); return }
  if (visited.has(file)) return
  visiting.add(file)
  for (const dependency of graph.get(file) || []) visit(dependency, [...trail, file])
  visiting.delete(file)
  visited.add(file)
}
for (const file of files) visit(file)
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
else console.log(`FSD boundaries, public APIs and import cycles checked: ${files.length} files`)
