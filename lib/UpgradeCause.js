"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.causeFilter = exports.matchesCause = exports.wonderCause = void 0;
/** The cause of an upgrade a Wonder gives. */
const wonderCause = (WonderType) => ({
    kind: 'wonder',
    Wonder: WonderType,
});
exports.wonderCause = wonderCause;
/** Whether `cause` is of `pattern`'s kind and has the same value for each other key `pattern` gives. */
const matchesCause = (pattern, cause) => cause !== undefined &&
    Object.entries(pattern).every(([key, value]) => cause[key] === value);
exports.matchesCause = matchesCause;
/** A filter from a pattern (see `matchesCause`), or the filter itself. */
const causeFilter = (cause) => typeof cause === 'function'
    ? cause
    : (candidate) => (0, exports.matchesCause)(cause, candidate);
exports.causeFilter = causeFilter;
//# sourceMappingURL=UpgradeCause.js.map