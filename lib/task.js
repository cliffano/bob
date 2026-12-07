/**
 * Bob task loading module.
 * Handles loading and parsing of task configuration files.
 *
 * @module task
 */
"use strict";
import async from "async";
import fs from "fs";
import p from "path";
import util from "util";

/**
 * Load Bob task configuration files in parallel.
 * Only task files in specified taskNames will be loaded.
 *
 * @param {Array} taskNames: an array of task names
 * @param {String} dir: base directory where task files are located
 * @param {Function} cb: standard cb(err, result) callback
 */
function load(taskNames, dir, cb) {
  const jobs = {};

  taskNames.forEach((taskName) => {
    jobs[taskName] = function (cb) {
      const file = p.join(dir, taskName + ".json");
      fs.access(file, fs.constants.F_OK, (err) => {
        if (err) {
          const _err = new Error(
            util.format(
              "Unknown command: %s, use --help for more info",
              taskName,
            ),
          );
          cb(_err);
        } else {
          fs.readFile(file, cb);
        }
      });
    };
  });

  function parse(err, results) {
    if (err) {
      cb(err, results);
      return;
    }
    for (const taskName of Object.keys(results)) {
      try {
        results[taskName] = JSON.parse(results[taskName]);
      } catch (parseErr) {
        cb(
          new Error(
            util.format(
              "Invalid JSON in task file %s.json: %s",
              taskName,
              parseErr.message,
            ),
          ),
        );
        return;
      }
    }
    cb(null, results);
  }

  async.parallel(jobs, parse);
}

const exports = {
  load: load,
};

export { exports as default };
