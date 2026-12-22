/**
 * Bob command-line interface module.
 * Provides CLI command handling and execution.
 *
 * @module cli
 */
"use strict";
import Bob from "./bob.js";
import cli from "bagofcli";
import fs from "fs";
import os from "os";
import p from "path";
import util from "util";

const APP_DIR = process.cwd(),
  DIRNAME = p.dirname(import.meta.url).replace("file://", ""),
  BOB_DIR = p.join(DIRNAME, "..");

/**
 * Internal function to execute Bob tasks from CLI arguments.
 * The command name is the first task, and any positional arguments after it
 * are the remaining tasks, e.g. `bob lint test` runs lint then test.
 *
 * @private
 * @param {Object} commandArg - bagofcli command argument
 * @param {Function} commandArg.name - returns the command name
 * @param {Array} [commandArg.args] - positional arguments after the command
 * @param {Boolean} [commandArg.quiet] - when true, hide command output
 */
function _exec(commandArg) {
  const quiet = commandArg.quiet === true,
    tasks = [commandArg.name()].concat(commandArg.args || []),
    pkgFile = p.join(APP_DIR, "package.json"),
    pkg = JSON.parse(fs.readFileSync(pkgFile)),
    bob = new Bob({
      appDir: APP_DIR,
      appName: pkg.name,
      appVersion: pkg.version,
      bobDir: BOB_DIR,
      bobMode: process.env.BOB_MODE || "human",
      maxBufferInKb: 1000,
      tmpDir: p.join(os.tmpdir(), ".bob", pkg.name),
      quiet: quiet,
    });

  function errorCb(err) {
    if (err.code && !isNaN(err.code)) {
      console.error(
        "%s | exit code %d",
        util.styleText("red", "FAILURE"),
        err.code,
      );
      process.exit(err.code);
    } else {
      console.error("%s | %s", util.styleText("red", "ERROR"), err.message);
    }
  }

  function successCb() {
    console.log("%s | exit code 0", util.styleText("green", "SUCCESS"));
  }

  bob.build(tasks, cli.exitCb(errorCb, successCb));
}

/**
 * Execute Bob CLI.
 */
function exec() {
  const commandFile = p.join(BOB_DIR, "conf", "commands.json"),
    commands = Object.keys(JSON.parse(fs.readFileSync(commandFile)).commands),
    configFile = p.join(APP_DIR, ".bob.json"),
    config = fs.existsSync(configFile)
      ? JSON.parse(fs.readFileSync(configFile))
      : {},
    actions = { commands: {} };

  // replace aliases with tasks
  let argv = process.argv.slice(0, 2);
  process.argv.slice(2, process.argv.length).forEach((arg) => {
    if (
      Object.keys(config).indexOf(arg) !== -1 &&
      commands.indexOf(arg) === -1
    ) {
      argv = argv.concat(config[arg].split(" "));
    } else {
      argv.push(arg);
    }
  });
  process.argv = argv;

  commands.forEach((command) => {
    actions.commands[command] = { action: _exec };
  });

  cli.command(DIRNAME, actions);
}

const exports = {
  exec: exec,
};

export { exports as default };
