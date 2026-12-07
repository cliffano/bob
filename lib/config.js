/**
 * Bob configuration loading module.
 * Handles loading and filtering of Bob configuration files.
 *
 * @module config
 */
"use strict";
import fs from "fs";
import p from "path";
import util from "util";

/**
 * Load and filter Bob application configuration file.
 * Config file will be filtered; fields not in taskNames will be removed.
 *
 * @param {Array} taskNames: an array of task names
 * @param {String} dir: base directory where config file is located
 * @param {Function} cb: standard cb(err, result) callback
 */
function load(taskNames, dir, cb) {
  const file = p.join(dir, ".bob.json");
  fs.exists(file, (exists) => {
    if (exists) {
      fs.readFile(file, (err, data) => {
        if (err) {
          cb(err);
        } else {
          _parse(file, data, taskNames, cb);
        }
      });
    } else {
      cb(null, {});
    }
  });
}

/**
 * Parse config file content, keeping only the fields in taskNames.
 * Invalid JSON, or JSON that is not an object, is passed to cb as an error.
 *
 * @private
 * @param {String} file - path to the config file, used in error messages
 * @param {String|Buffer} data - content of the config file
 * @param {Array} taskNames - an array of task names
 * @param {Function} cb - standard cb(err, result) callback
 */
function _parse(file, data, taskNames, cb) {
  let config;
  try {
    config = JSON.parse(data);
  } catch (err) {
    cb(new Error(util.format("Invalid JSON in %s: %s", file, err.message)));
    return;
  }
  if (config === null || typeof config !== "object" || Array.isArray(config)) {
    cb(new Error(util.format("Invalid config in %s: not a JSON object", file)));
  } else {
    Object.keys(config).forEach((key) => {
      if (taskNames.indexOf(key) === -1) {
        delete config[key];
      }
    });
    cb(null, config);
  }
}

const exports = {
  load: load,
};

export { exports as default };
