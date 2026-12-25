/**
 * ESLint formatter for the complexity task. ESLint's default stylish formatter
 * prints nothing when there are no problems, which leaves an empty report, so
 * this formatter always starts with a summary of what was checked.
 *
 * @module eslint-formatter
 */
"use strict";
import p from "path";
import util from "util";

/**
 * Pluralise a count with its noun, e.g. 1 file, 2 files.
 *
 * @private
 * @param {Number} count - The count
 * @param {String} noun - The singular noun
 * @returns {String} The count followed by the singular or plural noun
 */
function _plural(count, noun) {
  return util.format("%d %s%s", count, noun, count === 1 ? "" : "s");
}

/**
 * Format a single lint message as a report line.
 *
 * @private
 * @param {Object} message - ESLint lint message
 * @returns {String} The report line
 */
function _messageLine(message) {
  return util
    .format(
      "  %d:%d  %s  %s  %s",
      message.line || 0,
      message.column || 0,
      message.severity === 2 ? "error" : "warning",
      message.message,
      message.ruleId || "",
    )
    .trimEnd();
}

/**
 * Format ESLint results as a text report, starting with a summary line and
 * followed by the problems of each file that has any.
 *
 * @param {Array} results - ESLint lint results, one per checked file
 * @param {Object} [context] - ESLint formatter context
 * @param {String} [context.cwd] - Directory that file paths are relative to
 * @returns {String} The text report
 */
function format(results, context) {
  const cwd = (context && context.cwd) || process.cwd();
  let errors = 0,
    warnings = 0;
  const sections = [];

  results.forEach((result) => {
    errors += result.errorCount;
    warnings += result.warningCount;
    if (result.messages.length > 0) {
      sections.push(
        [p.relative(cwd, result.filePath)]
          .concat(result.messages.map(_messageLine))
          .join("\n"),
      );
    }
  });

  const summary = util.format(
    "Checked %s, found %s and %s.",
    _plural(results.length, "file"),
    _plural(errors, "error"),
    _plural(warnings, "warning"),
  );
  return [summary].concat(sections).join("\n\n") + "\n";
}

export default format;
