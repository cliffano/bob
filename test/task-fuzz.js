"use strict";
import fs from "fs";

import * as fc from "fast-check";
import referee from "@sinonjs/referee";
import sinon from "sinon";

import task from "../lib/task.js";

describe("task - load", function () {
  beforeEach(function () {
    sinon.stub(fs, "access").callsArgWith(2);
    sinon.stub(fs, "readFile");
  });

  afterEach(function () {
    sinon.restore();
  });

  it("should either pass all parsed tasks or an error to callback when task files have any content", function () {
    const content = fc.oneof(fc.json(), fc.string());
    fc.assert(
      fc.property(content, content, function (content1, content2) {
        fs.readFile
          .withArgs("somedir/task1.json")
          .callsArgWith(1, null, content1);
        fs.readFile
          .withArgs("somedir/task2.json")
          .callsArgWith(1, null, content2);

        // async.parallel calls back synchronously when every job does
        const outcome = { calls: 0 };
        task.load(["task1", "task2"], "somedir", function (err, results) {
          outcome.calls += 1;
          outcome.err = err;
          outcome.results = results;
        });

        referee.assert.equals(outcome.calls, 1);
        if (outcome.err) {
          referee.assert.isTrue(outcome.err instanceof Error);
          referee.assert.isUndefined(outcome.results);
        } else {
          referee.assert.isNull(outcome.err);
          referee.assert.equals(Object.keys(outcome.results), [
            "task1",
            "task2",
          ]);
        }
      }),
    );
  });
});
