"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inPass = exports.announce = exports.emitNow = void 0;
const passes = [];
/** Emits `unit:upgraded`: `(unit, from, to, cause)`, or `(unit, from, to)` when there is no cause, as 0.1 did. */
const emitNow = (engine, unit, from, to, cause) => {
    if (cause === undefined) {
        engine.emit('unit:upgraded', unit, from, to);
        return;
    }
    engine.emit('unit:upgraded', unit, from, to, cause);
};
exports.emitNow = emitNow;
/**
 * Asks for `unit:upgraded` to be emitted when the current pass ends. Returns `false` outside `upgradeUnit`, where the
 *  caller emits at once. The same unit, types and engine asked for twice in a pass are announced once.
 */
const announce = (engine, unit, from, to, cause) => {
    const pass = passes[passes.length - 1];
    if (pass === undefined) {
        return false;
    }
    if (!pass.some(([asked, upgraded, was, is]) => asked === engine && upgraded === unit && was === from && is === to)) {
        pass.push([engine, unit, from, to, cause]);
    }
    return true;
};
exports.announce = announce;
/**
 * Runs `run` as a pass of its own, then sends what its emit rules asked for, in the order they asked. Nothing is sent
 *  if `run` throws. If a listener throws, the rest are still sent and the first error is thrown after.
 */
const inPass = (run) => {
    const pass = [];
    passes.push(pass);
    let result;
    try {
        result = run();
    }
    finally {
        passes.pop();
    }
    // A listener that throws doesn't stop the rest being told: the first error is thrown once they all have been.
    const errors = [];
    pass.forEach((announcement) => {
        try {
            (0, exports.emitNow)(...announcement);
        }
        catch (error) {
            errors.push(error);
        }
    });
    if (errors.length > 0) {
        throw errors[0];
    }
    return result;
};
exports.inPass = inPass;
//# sourceMappingURL=upgradePass.js.map