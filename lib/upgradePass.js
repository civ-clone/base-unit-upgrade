"use strict";
// The upgrades `upgradeUnit` is running the `Upgraded` rules for, innermost last, so that an emitter can tell whether
//  another has already announced this one (base-unit-upgrade#3). Internal: not part of the package's API.
Object.defineProperty(exports, "__esModule", { value: true });
exports.currentPass = exports.inPass = void 0;
const passes = [];
/** Runs `run` as a pass of its own, and returns what it returns. */
const inPass = (run) => {
    passes.push({});
    try {
        return run();
    }
    finally {
        passes.pop();
    }
};
exports.inPass = inPass;
/** The pass the `Upgraded` rules are running in, or `undefined` outside `upgradeUnit`. */
const currentPass = () => passes[passes.length - 1];
exports.currentPass = currentPass;
//# sourceMappingURL=upgradePass.js.map