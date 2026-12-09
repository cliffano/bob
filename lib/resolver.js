/**
 * Bob dependency path resolver module.
 * Resolves the location of Bob's dependency packages, supporting both the
 * nested node_modules layout of a global installation and the hoisted
 * node_modules layout of a local (devDependency) installation.
 *
 * @module resolver
 */
"use strict";
import fs from "fs";
import { createRequire } from "module";
import p from "path";

// Matches `{bob}/node_modules/<package><rest>` and `{bob}/node_modules/.bin/<bin><rest>`,
// where package can be scoped (e.g. `@scope/name`) and rest is the remaining path.
const MODULE_PATH_PATTERN =
  /\{bob\}\/node_modules\/(\.bin\/)?((?:@[^/\s]+\/)?[^/\s]+)(\S*)/g;

/**
 * Find the directory of a package, following Node.js module lookup paths
 * starting from Bob's installation directory.
 *
 * @private
 * @param {String} bobDir: directory where Bob's installation is located
 * @param {String} pkgName: name of the package to find
 * @return {String} the package directory, or null if it can't be found
 */
function _packageDir(bobDir, pkgName) {
  const require = createRequire(p.join(bobDir, "package.json"));
  // lookup paths are null when package name is a Node.js built-in module
  const lookupPaths = require.resolve.paths(pkgName) || [];
  for (const lookupPath of lookupPaths) {
    const pkgDir = p.join(lookupPath, pkgName);
    if (fs.existsSync(p.join(pkgDir, "package.json"))) {
      return pkgDir;
    }
  }
  return null;
}

/**
 * Find the executable file of a package's bin, as declared in its package.json .
 *
 * @private
 * @param {String} pkgDir: directory of the package
 * @param {String} binName: name of the bin
 * @return {String} the bin file path, or null if the package doesn't declare the bin
 */
function _binFile(pkgDir, binName) {
  try {
    const pkg = JSON.parse(fs.readFileSync(p.join(pkgDir, "package.json")));
    const bin =
      typeof pkg.bin === "string" ? pkg.bin : pkg.bin && pkg.bin[binName];
    return typeof bin === "string" ? p.join(pkgDir, bin) : null;
  } catch {
    return null;
  }
}

/**
 * Replace `{bob}/node_modules/...` references in a command with the actual
 * location of Bob's dependency packages.
 * `{bob}/node_modules/<package>/<path>` is replaced with the package directory
 * followed by the path, and `{bob}/node_modules/.bin/<bin>` is replaced with
 * the bin file declared in the package.json of the package with the same name.
 * A reference that can't be resolved is left unchanged.
 *
 * @param {String} command: command which might contain `{bob}/node_modules/...` references
 * @param {String} bobDir: directory where Bob's installation is located
 * @return {String} the command with resolved references
 */
function resolve(command, bobDir) {
  if (typeof bobDir !== "string" || !p.isAbsolute(bobDir)) {
    return command;
  }
  return command.replace(
    MODULE_PATH_PATTERN,
    function (match, dotBin, name, rest) {
      const pkgDir = _packageDir(bobDir, name);
      if (!pkgDir) {
        return match;
      }
      if (dotBin) {
        const binFile = _binFile(pkgDir, name);
        return binFile ? binFile + rest : match;
      }
      return pkgDir + rest;
    },
  );
}

const exports = {
  resolve: resolve,
};

export { exports as default };
