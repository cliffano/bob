"use strict";
import * as fc from "fast-check";
import referee from "@sinonjs/referee";

import Bob from "../lib/bob.js";

const COMMAND_PARTS = ["bin", "opts", "preOpts", "args", "postOpts"];
const BOB_MODES = ["human", "robot"];

// Tokens are kept free of spaces, template braces, and format specifiers so
// that the command string can be compared token by token.
const token = fc.stringMatching(/^[a-z0-9]{1,8}$/);

// A command part is missing, null, a plain value, or a value per Bob mode.
const commandPart = fc.oneof(
  fc.constant(undefined),
  fc.constant(null),
  token,
  fc.record({ human: token, robot: token }, { requiredKeys: [] }),
);

const taskType = fc.record(
  Object.fromEntries(COMMAND_PARTS.map((part) => [part, commandPart])),
  { requiredKeys: [] },
);

/**
 * Generate task names, Bob task definitions, and app config, where each task
 * has a default type and app config may pick one or more of its types.
 */
const buildSettings = fc
  .uniqueArray(token, { minLength: 1, maxLength: 4 })
  .chain((taskNames) =>
    fc
      .tuple(
        ...taskNames.map(() =>
          fc.uniqueArray(token, { minLength: 1, maxLength: 3 }).chain((types) =>
            fc
              .record({
                types: fc.tuple(...types.map(() => taskType)),
                chosen: fc.oneof(
                  fc.constant(undefined),
                  fc.constantFrom(...types),
                  fc.subarray(types, { minLength: 1 }),
                ),
              })
              .map(({ types: typeDefs, chosen }) => ({
                typeNames: types,
                typeDefs,
                chosen,
              })),
          ),
        ),
      )
      .map((tasks) => ({ taskNames, tasks })),
  )
  .map(({ taskNames, tasks }) => {
    const bobTasks = {};
    const appConfig = {};
    taskNames.forEach((taskName, i) => {
      const { typeNames, typeDefs, chosen } = tasks[i];
      bobTasks[taskName] = {
        default: typeNames[0],
        types: Object.fromEntries(
          typeNames.map((typeName, j) => [typeName, typeDefs[j]]),
        ),
      };
      if (chosen !== undefined) {
        appConfig[taskName] = { type: chosen };
      }
    });
    return { taskNames, settings: { bobTasks, appConfig } };
  });

/**
 * The parts of a command line, in order, after resolving per-mode values,
 * falling back from preOpts to opts, and skipping undefined and null parts.
 *
 * @param {Object} type - task type definition
 * @param {String} bobMode - human or robot
 * @return {Array} command line parts
 */
function expectedParts(type, bobMode) {
  const resolve = (value) =>
    value !== null && typeof value === "object" ? value[bobMode] : value;
  const preOpts = resolve(type.preOpts) || resolve(type.opts);
  return [
    resolve(type.bin),
    preOpts,
    resolve(type.args),
    resolve(type.postOpts),
  ].filter((part) => part);
}

describe("bob - _taskTypeNames", function () {
  it("should return app config types when set, otherwise the task default, always as an array", function () {
    fc.assert(
      fc.property(buildSettings, function ({ taskNames, settings }) {
        const bob = new Bob({});
        taskNames.forEach((taskName) => {
          const result = bob._taskTypeNames(taskName, settings);
          const chosen = settings.appConfig[taskName]?.type;

          referee.assert.isTrue(Array.isArray(result));
          if (chosen === undefined) {
            referee.assert.equals(result, [
              settings.bobTasks[taskName].default,
            ]);
          } else {
            referee.assert.equals(result, [chosen].flat());
          }
        });
      }),
    );
  });
});

describe("bob - _commands", function () {
  it("should create one command per task type with only the defined parts for the Bob mode", function () {
    fc.assert(
      fc.property(
        buildSettings,
        fc.constantFrom(...BOB_MODES),
        function ({ taskNames, settings }, bobMode) {
          const bob = new Bob({ bobMode: bobMode });
          const expected = [];
          taskNames.forEach((taskName) => {
            bob._taskTypeNames(taskName, settings).forEach((typeName) => {
              const type = settings.bobTasks[taskName].types[typeName];
              expected.push({
                exec: expectedParts(type, bobMode).join(" "),
                meta: { task: taskName, type: typeName },
              });
            });
          });

          // _commands is synchronous here because jazz processes templates
          // without placeholders immediately
          let outcome;
          bob._commands(taskNames, settings, function (err, commands) {
            outcome = { err: err, commands: commands };
          });

          referee.assert.isNull(outcome.err);
          referee.assert.equals(outcome.commands, expected);
        },
      ),
    );
  });
});
