/**
 * JSDoc configuration for the doc task.
 *
 * clean-jsdoc-theme writes root-absolute links (e.g. /_assets/styles.css), so
 * its basePath has to match the path the docs are served from. Bob's site task
 * publishes .bob/ to GitHub Pages, which serves a project site under the
 * repository name, i.e. https://<owner>.github.io/<repo>/doc/jsdoc/ .
 *
 * This is a CommonJS module because JSDoc loads a .js configuration with
 * require(), and its directory's package.json overrides Bob's "type": "module".
 *
 * @module jsdoc-conf
 */
"use strict";
const fs = require("fs");
const p = require("path");

const DOC_DIR = "doc/jsdoc";

/**
 * Get the repository name from a package.json repository field, supporting
 * URL (https, git+https, ssh, scp-like) and shorthand (owner/repo,
 * github:owner/repo) forms.
 *
 * @private
 * @param {String|Object} repository - package.json repository field
 * @returns {String|undefined} The repository name, or undefined when unknown
 */
function _repoName(repository) {
  const url =
    typeof repository === "string" ? repository : repository && repository.url;
  if (typeof url !== "string") {
    return undefined;
  }
  const match = url.trim().match(/([^/:]+?)(?:\.git)?\/*$/);
  return match ? match[1] : undefined;
}

/**
 * Get the base path the docs are served from: the repository name from the
 * application's package.json, or from GITHUB_REPOSITORY when package.json has
 * none, followed by the doc directory. Fall back to / when neither is known.
 *
 * @param {String} appDir - Application directory containing package.json
 * @param {Object} env - Environment variables
 * @returns {String} The base path
 */
function basePath(appDir, env) {
  let repository;
  try {
    repository = JSON.parse(
      fs.readFileSync(p.join(appDir, "package.json"), "utf8"),
    ).repository;
  } catch {
    repository = undefined;
  }
  const name = _repoName(repository) || _repoName(env.GITHUB_REPOSITORY);
  return name ? "/" + name + "/" + DOC_DIR + "/" : "/";
}

module.exports = {
  plugins: ["plugins/markdown"],
  opts: {
    basePath: basePath(process.cwd(), process.env),
  },
  basePath,
};
