"use strict";
import Bob from "../lib/bob.js";
import fs from "fs";
import p from "path";
import { fileURLToPath } from "url";
import config from "../lib/config.js";
import runner from "../lib/runner.js";
import task from "../lib/task.js";
import sinon from "sinon";
import referee from "@sinonjs/referee";

describe("testbob - build", function () {
  beforeEach(function () {
    this.mockRunner = sinon.mock(runner);
  });

  afterEach(function () {
    this.mockRunner.verify();
    this.mockRunner.restore();
  });

  it("should construct commands and pass them to series", function (done) {
    this.mockRunner
      .expects("execSeries")
      .withArgs(["command1", "command2"])
      .callsArgWith(2, null, "someresult");
    const bob = new Bob({});
    bob._init = function (taskNames, cb) {
      cb(null, "somesettings");
    };
    bob._commands = function (taskNames, settings, cb) {
      cb(null, ["command1", "command2"]);
    };
    bob.build(["task1", "task2"], function (err, result) {
      referee.assert.isNull(err);
      referee.assert.equals(result, "someresult");
      done();
    });
  });

  it("should pass error to callback when initialisation causes error", function (done) {
    const bob = new Bob({});
    bob._init = function (taskNames, cb) {
      cb(new Error("someerror"));
    };
    bob._commands = function (taskNames, settings, cb) {
      cb(null, ["command1", "command2"]);
    };
    bob.build(["task1", "task2"], function (err, result) {
      referee.assert.equals(err.message, "someerror");
      referee.assert.isUndefined(result);
      done();
    });
  });

  it("should pass error to callback when constructing commands causes error", function (done) {
    const bob = new Bob({});
    bob._init = function (taskNames, cb) {
      cb(null, "somesettings");
    };
    bob._commands = function (taskNames, settings, cb) {
      cb(new Error("someerror"), ["command1", "command2"]);
    };
    bob.build(["task1", "task2"], function (err, result) {
      referee.assert.equals(err.message, "someerror");
      referee.assert.isUndefined(result);
      done();
    });
  });
});

describe("testbob - init", function () {
  beforeEach(function () {
    this.mockConfig = sinon.mock(config);
    this.mockTask = sinon.mock(task);
  });

  afterEach(function () {
    this.mockConfig.verify();
    this.mockConfig.restore();
    this.mockTask.verify();
    this.mockTask.restore();
  });

  it("should load task, load config, and install dependencies", function (done) {
    const mockAppConfig = {
      task1: { type: "type1" },
      task2: { type: "type2" },
    };
    const mockBobTasks = {
      task1: { default: "type1" },
      task2: { default: "type2" },
    };
    this.mockTask
      .expects("load")
      .once()
      .withArgs(["task1", "task2"], "/somebobdir/conf/tasks")
      .callsArgWith(2, null, mockBobTasks);
    this.mockConfig
      .expects("load")
      .once()
      .withArgs(["task1", "task2"], "/someappdir")
      .callsArgWith(2, null, mockAppConfig);
    const bob = new Bob({ bobDir: "/somebobdir", appDir: "/someappdir" });
    bob._init(["task1", "task2"], done);
  });

  it("should pass error to callback when task loading causes an error", function (done) {
    this.mockTask
      .expects("load")
      .once()
      .withArgs(["task1", "task2"], "/somebobdir/conf/tasks")
      .callsArgWith(2, new Error("someerror"));
    const bob = new Bob({ bobDir: "/somebobdir", appDir: "/someappdir" });
    bob._init(["task1", "task2"], function (err) {
      referee.assert.equals(err.message, "someerror");
      done();
    });
  });
});

describe("testbob - commands", function () {
  it("should construct commands and pass them to callback", function () {
    const bob = new Bob({ bobMode: "robot" });
    const taskNames = ["lint"];
    const settings = {
      appConfig: { lint: { type: "jshint" } },
      bobTasks: {
        lint: {
          default: "jshint",
          types: {
            jshint: {
              bin: "{bob}/node_modules/jshint/bin/jshint",
              opts: { human: "", robot: "--jslint-reporter" },
              args: "lib/ test/",
            },
          },
        },
      },
    };
    bob._commands(taskNames, settings, function (err, results) {
      referee.assert.equals(err, null);
      referee.assert.equals(
        results[0].exec,
        "/node_modules/jshint/bin/jshint --jslint-reporter lib/ test/",
      );
      referee.assert.equals(results[0].meta.task, "lint");
      referee.assert.equals(results[0].meta.type, "jshint");
    });
  });

  it("should construct commands with pre and post opts and pass them to callback", function () {
    const bob = new Bob({ bobMode: "robot" });
    const taskNames = ["lint"];
    const settings = {
      appConfig: { lint: { type: "jshint" } },
      bobTasks: {
        lint: {
          default: "jshint",
          types: {
            jshint: {
              bin: "{bob}/node_modules/jshint/bin/jshint",
              postOpts: { human: "", robot: "--jslint-reporter" },
              args: "lib/ test/",
            },
          },
        },
      },
    };
    bob._commands(taskNames, settings, function (err, results) {
      referee.assert.equals(err, null);
      referee.assert.equals(
        results[0].exec,
        "/node_modules/jshint/bin/jshint lib/ test/ --jslint-reporter",
      );
      referee.assert.equals(results[0].meta.task, "lint");
      referee.assert.equals(results[0].meta.type, "jshint");
    });
  });

  it("should pass error to callback when app config sets a type that does not exist", function () {
    const bob = new Bob({ bobMode: "robot" });
    const taskNames = ["lint", "complexity"];
    const settings = {
      appConfig: { complexity: { type: "plato" } },
      bobTasks: {
        lint: {
          default: "eslint",
          types: { eslint: { bin: "eslint", args: "lib/" } },
        },
        complexity: {
          default: "eslint",
          types: { eslint: { bin: "eslint", args: "lib" } },
        },
      },
    };
    let called = 0;
    bob._commands(taskNames, settings, function (err, results) {
      called += 1;
      referee.assert.equals(
        err.message,
        "Unknown type plato for task complexity, available types: eslint",
      );
      referee.assert.isUndefined(results);
    });
    referee.assert.equals(called, 1);
  });

  it("should skip null command parts when constructing commands", function () {
    const bob = new Bob({ bobMode: "robot" });
    const taskNames = ["lint"];
    const settings = {
      appConfig: {},
      bobTasks: {
        lint: {
          default: "eslint",
          types: {
            eslint: {
              bin: "eslint",
              preOpts: null,
              args: "lib/",
              postOpts: null,
            },
          },
        },
      },
    };
    bob._commands(taskNames, settings, function (err, results) {
      referee.assert.equals(err, null);
      referee.assert.equals(results[0].exec, "eslint lib/");
    });
  });
});

describe("testbob - taskTypeNames", function () {
  it("should get task type from app config when available", function () {
    const settings = {
      appConfig: {
        task1: { type: ["type1"] },
      },
    };
    const bob = new Bob({});
    const taskTypeNames = bob._taskTypeNames("task1", settings);
    referee.assert.equals(taskTypeNames, ["type1"]);
  });

  it("should get task type from bob tasks when app config is not available", function () {
    const settings = {
      appConfig: {},
      bobTasks: {
        task1: { default: "type1" },
      },
    };
    const bob = new Bob({});
    const taskTypeNames = bob._taskTypeNames("task1", settings);
    referee.assert.equals(taskTypeNames, ["type1"]);
  });

  it("should keep multiple default task types from bob tasks in order", function () {
    const settings = {
      appConfig: {},
      bobTasks: {
        task1: { default: ["type1", "type2"] },
      },
    };
    const bob = new Bob({});
    const taskTypeNames = bob._taskTypeNames("task1", settings);
    referee.assert.equals(taskTypeNames, ["type1", "type2"]);
  });
});

describe("testbob - updep task", function () {
  it("should upgrade dependencies, refresh the lockfile, then update transitive dependencies", function (done) {
    const bobDir = p.resolve(p.dirname(fileURLToPath(import.meta.url)), "..");
    const settings = {
      appConfig: {},
      bobTasks: {
        updep: JSON.parse(
          fs.readFileSync(p.join(bobDir, "conf", "tasks", "updep.json")),
        ),
      },
    };
    const bob = new Bob({ appDir: "/someappdir", bobDir: bobDir });
    bob._commands(["updep"], settings, function (err, commands) {
      referee.assert.isNull(err);
      referee.assert.equals(commands.length, 3);
      referee.assert.equals(commands[0].meta, {
        task: "updep",
        type: "pkjutil",
      });
      referee.assert.match(
        commands[0].exec,
        /\/node_modules\/pkjutil\/bin\/pkjutil\.js --file \/someappdir\/package\.json upgrade-dependencies$/,
      );
      referee.assert.equals(commands[1].meta, { task: "updep", type: "npm" });
      referee.assert.equals(
        commands[1].exec,
        "npm install --package-lock-only",
      );
      referee.assert.equals(commands[2].meta, {
        task: "updep",
        type: "npm-update",
      });
      referee.assert.equals(commands[2].exec, "npm update --package-lock-only");
      done();
    });
  });
});

describe("testbob - commands with local installation", function () {
  afterEach(function () {
    sinon.restore();
  });

  it("should resolve hoisted dependency bin when bob is installed locally", function (done) {
    sinon
      .stub(fs, "existsSync")
      .callsFake((file) => file === "/app/node_modules/mocha/package.json");
    sinon
      .stub(fs, "readFileSync")
      .withArgs("/app/node_modules/mocha/package.json")
      .returns(JSON.stringify({ bin: { mocha: "./bin/mocha.js" } }));
    const bob = new Bob({ bobDir: "/app/node_modules/bob", bobMode: "robot" });
    const settings = {
      appConfig: {},
      bobTasks: {
        test: {
          default: "mocha",
          types: {
            mocha: {
              bin: "{bob}/node_modules/.bin/mocha",
              args: "test/",
            },
          },
        },
      },
    };
    bob._commands(["test"], settings, function (err, results) {
      referee.assert.equals(err, null);
      referee.assert.equals(
        results[0].exec,
        "/app/node_modules/mocha/bin/mocha.js test/",
      );
      done();
    });
  });
});
