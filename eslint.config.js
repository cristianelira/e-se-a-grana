// @ts-check
// ESLint flat config for the What if app.
// The blocks below turn the Clean Architecture dependency rule into lint errors,
// so it is enforced for every author (human or Claude), not just written down.
//
// Assumes the path alias "@/*" -> "./src/*" in tsconfig.json
// (the Expo template ships "@/*" -> "./*"; change it when scaffolding).

const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

/** Import patterns (alias and relative) that point into the given layers. */
const layers = (/** @type {string[]} */ ...names) =>
  names.flatMap((name) => [`@/${name}`, `@/${name}/**`, `**/${name}/**`]);

const FRAMEWORKS = [
  "react",
  "react/**",
  "react-native",
  "react-native-*",
  "expo",
  "expo-*",
  "@expo/**",
  "@nozbe/**",
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*", "android/*", "ios/*"],
  },

  // ---------------------------------------------------------------
  // domain: pure TypeScript, deterministic, depends on nothing
  // ---------------------------------------------------------------
  {
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: FRAMEWORKS,
              message:
                "Domain is pure TypeScript: no framework or database imports (Clean Architecture).",
            },
            {
              group: layers("application", "data", "presentation", "main"),
              message:
                "Domain depends on nothing. Define an interface in domain/ and implement it in data/.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message:
            "Domain is deterministic: receive `now: IsoTimestamp` as a parameter instead of new Date().",
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message:
            "Domain is deterministic: receive `now: IsoTimestamp` as a parameter instead of Date.now().",
        },
        {
          selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
          message: "Domain is deterministic: receive ids/random values as parameters.",
        },
        {
          selector: "CallExpression[callee.property.name='toFixed']",
          message: "Money is integer cents in the domain; formatting belongs to presentation.",
        },
      ],
    },
  },

  // ---------------------------------------------------------------
  // application: use cases, framework-agnostic, depends only on domain
  // ---------------------------------------------------------------
  {
    files: ["src/application/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: FRAMEWORKS,
              message:
                "Use cases are framework-agnostic: talk to the repository interfaces in domain/.",
            },
            {
              group: layers("data", "presentation", "main"),
              message: "application depends only on domain.",
            },
          ],
        },
      ],
    },
  },

  // ---------------------------------------------------------------
  // data: implements domain interfaces; knows nothing about UI or use cases
  // ---------------------------------------------------------------
  {
    files: ["src/data/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: layers("application", "presentation", "main"),
              message:
                "data depends only on domain (it implements the domain repository interfaces).",
            },
          ],
        },
      ],
    },
  },

  // ---------------------------------------------------------------
  // presentation + routes: never touch persistence directly
  // (whether components may use WatermelonDB observables is an open decision → ADR)
  // ---------------------------------------------------------------
  {
    files: ["src/presentation/**/*.{ts,tsx}", "app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: layers("data"),
              message:
                "UI never imports the data layer. Go through a use case (application/) wired in main/.",
            },
          ],
        },
      ],
    },
  },
]);
