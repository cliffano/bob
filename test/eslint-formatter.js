"use strict";
import referee from "@sinonjs/referee";

import format from "../lib/eslint-formatter.js";

describe("eslint-formatter - format", function () {
  it("should print only the summary when there are no problems", function () {
    const results = [
      {
        filePath: "/someapp/lib/a.js",
        errorCount: 0,
        warningCount: 0,
        messages: [],
      },
      {
        filePath: "/someapp/lib/b.js",
        errorCount: 0,
        warningCount: 0,
        messages: [],
      },
    ];
    referee.assert.equals(
      format(results, { cwd: "/someapp" }),
      "Checked 2 files, found 0 errors and 0 warnings.\n",
    );
  });

  it("should list the problems of each file when there are problems", function () {
    const results = [
      {
        filePath: "/someapp/lib/a.js",
        errorCount: 1,
        warningCount: 1,
        messages: [
          {
            line: 43,
            column: 3,
            severity: 1,
            message: "Function 'parse' has a complexity of 11.",
            ruleId: "complexity",
          },
          {
            line: 50,
            column: 5,
            severity: 2,
            message: "Parsing error: Unexpected token",
            ruleId: null,
          },
        ],
      },
      {
        filePath: "/someapp/lib/b.js",
        errorCount: 0,
        warningCount: 0,
        messages: [],
      },
    ];
    referee.assert.equals(
      format(results, { cwd: "/someapp" }),
      "Checked 2 files, found 1 error and 1 warning.\n\n" +
        "lib/a.js\n" +
        "  43:3  warning  Function 'parse' has a complexity of 11.  complexity\n" +
        "  50:5  error  Parsing error: Unexpected token\n",
    );
  });

  it("should use zero position and current directory when they are missing", function () {
    const results = [
      {
        filePath: process.cwd() + "/lib/a.js",
        errorCount: 1,
        warningCount: 0,
        messages: [{ severity: 2, message: "Some error", ruleId: "some-rule" }],
      },
    ];
    referee.assert.equals(
      format(results),
      "Checked 1 file, found 1 error and 0 warnings.\n\n" +
        "lib/a.js\n" +
        "  0:0  error  Some error  some-rule\n",
    );
  });
});
