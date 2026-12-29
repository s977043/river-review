#!/usr/bin/env node
import { createRequire as __WEBPACK_EXTERNAL_createRequire } from "module";
/******/ var __webpack_modules__ = ({

/***/ 779:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
function fmtDef(validate, compare) {
    return { validate, compare };
}
exports.fullFormats = {
    // date: http://tools.ietf.org/html/rfc3339#section-5.6
    date: fmtDef(date, compareDate),
    // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
    time: fmtDef(getTime(true), compareTime),
    "date-time": fmtDef(getDateTime(true), compareDateTime),
    "iso-time": fmtDef(getTime(), compareIsoTime),
    "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
    // duration: https://tools.ietf.org/html/rfc3339#appendix-A
    duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
    uri,
    "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
    // uri-template: https://tools.ietf.org/html/rfc6570
    "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
    // For the source: https://gist.github.com/dperini/729294
    // For test cases: https://mathiasbynens.be/demo/url-regex
    url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
    email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
    hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
    // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
    ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
    ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
    regex,
    // uuid: http://tools.ietf.org/html/rfc4122
    uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
    // JSON-pointer: https://tools.ietf.org/html/rfc6901
    // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
    "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
    "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
    // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
    "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
    // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
    // byte: https://github.com/miguelmota/is-base64
    byte,
    // signed 32 bit integer
    int32: { type: "number", validate: validateInt32 },
    // signed 64 bit integer
    int64: { type: "number", validate: validateInt64 },
    // C-type float
    float: { type: "number", validate: validateNumber },
    // C-type double
    double: { type: "number", validate: validateNumber },
    // hint to the UI to hide input strings
    password: true,
    // unchecked string payload
    binary: true,
};
exports.fastFormats = {
    ...exports.fullFormats,
    date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
    time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
    "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
    "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
    "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
    // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
    uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
    "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
    // email (sources from jsen validator):
    // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
    // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
    email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i,
};
exports.formatNames = Object.keys(exports.fullFormats);
function isLeapYear(year) {
    // https://tools.ietf.org/html/rfc3339#appendix-C
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
const DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
const DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function date(str) {
    // full-date from http://tools.ietf.org/html/rfc3339#section-5.6
    const matches = DATE.exec(str);
    if (!matches)
        return false;
    const year = +matches[1];
    const month = +matches[2];
    const day = +matches[3];
    return (month >= 1 &&
        month <= 12 &&
        day >= 1 &&
        day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]));
}
function compareDate(d1, d2) {
    if (!(d1 && d2))
        return undefined;
    if (d1 > d2)
        return 1;
    if (d1 < d2)
        return -1;
    return 0;
}
const TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
function getTime(strictTimeZone) {
    return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
            return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || (strictTimeZone && !tz))
            return false;
        if (hr <= 23 && min <= 59 && sec < 60)
            return true;
        // leap second
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
    };
}
function compareTime(s1, s2) {
    if (!(s1 && s2))
        return undefined;
    const t1 = new Date("2020-01-01T" + s1).valueOf();
    const t2 = new Date("2020-01-01T" + s2).valueOf();
    if (!(t1 && t2))
        return undefined;
    return t1 - t2;
}
function compareIsoTime(t1, t2) {
    if (!(t1 && t2))
        return undefined;
    const a1 = TIME.exec(t1);
    const a2 = TIME.exec(t2);
    if (!(a1 && a2))
        return undefined;
    t1 = a1[1] + a1[2] + a1[3];
    t2 = a2[1] + a2[2] + a2[3];
    if (t1 > t2)
        return 1;
    if (t1 < t2)
        return -1;
    return 0;
}
const DATE_TIME_SEPARATOR = /t|\s/i;
function getDateTime(strictTimeZone) {
    const time = getTime(strictTimeZone);
    return function date_time(str) {
        // http://tools.ietf.org/html/rfc3339#section-5.6
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
    };
}
function compareDateTime(dt1, dt2) {
    if (!(dt1 && dt2))
        return undefined;
    const d1 = new Date(dt1).valueOf();
    const d2 = new Date(dt2).valueOf();
    if (!(d1 && d2))
        return undefined;
    return d1 - d2;
}
function compareIsoDateTime(dt1, dt2) {
    if (!(dt1 && dt2))
        return undefined;
    const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
    const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
    const res = compareDate(d1, d2);
    if (res === undefined)
        return undefined;
    return res || compareTime(t1, t2);
}
const NOT_URI_FRAGMENT = /\/|:/;
const URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
function uri(str) {
    // http://jmrware.com/articles/2009/uri_regexp/URI_regex.html + optional protocol + required "."
    return NOT_URI_FRAGMENT.test(str) && URI.test(str);
}
const BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
function byte(str) {
    BYTE.lastIndex = 0;
    return BYTE.test(str);
}
const MIN_INT32 = -(2 ** 31);
const MAX_INT32 = 2 ** 31 - 1;
function validateInt32(value) {
    return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
}
function validateInt64(value) {
    // JSON and javascript max Int is 2**53, so any int that passes isInteger is valid for Int64
    return Number.isInteger(value);
}
function validateNumber() {
    return true;
}
const Z_ANCHOR = /[^\\]\\Z/;
function regex(str) {
    if (Z_ANCHOR.test(str))
        return false;
    try {
        new RegExp(str);
        return true;
    }
    catch (e) {
        return false;
    }
}
//# sourceMappingURL=formats.js.map

/***/ }),

/***/ 2815:
/***/ ((module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const formats_1 = __nccwpck_require__(779);
const limit_1 = __nccwpck_require__(1284);
const codegen_1 = __nccwpck_require__(1436);
const fullName = new codegen_1.Name("fullFormats");
const fastName = new codegen_1.Name("fastFormats");
const formatsPlugin = (ajv, opts = { keywords: true }) => {
    if (Array.isArray(opts)) {
        addFormats(ajv, opts, formats_1.fullFormats, fullName);
        return ajv;
    }
    const [formats, exportName] = opts.mode === "fast" ? [formats_1.fastFormats, fastName] : [formats_1.fullFormats, fullName];
    const list = opts.formats || formats_1.formatNames;
    addFormats(ajv, list, formats, exportName);
    if (opts.keywords)
        (0, limit_1.default)(ajv);
    return ajv;
};
formatsPlugin.get = (name, mode = "full") => {
    const formats = mode === "fast" ? formats_1.fastFormats : formats_1.fullFormats;
    const f = formats[name];
    if (!f)
        throw new Error(`Unknown format "${name}"`);
    return f;
};
function addFormats(ajv, list, fs, exportName) {
    var _a;
    var _b;
    (_a = (_b = ajv.opts.code).formats) !== null && _a !== void 0 ? _a : (_b.formats = (0, codegen_1._) `require("ajv-formats/dist/formats").${exportName}`);
    for (const f of list)
        ajv.addFormat(f, fs[f]);
}
module.exports = exports = formatsPlugin;
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports["default"] = formatsPlugin;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 1284:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.formatLimitDefinition = void 0;
const ajv_1 = __nccwpck_require__(2463);
const codegen_1 = __nccwpck_require__(1436);
const ops = codegen_1.operators;
const KWDs = {
    formatMaximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
    formatMinimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
    formatExclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
    formatExclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE },
};
const error = {
    message: ({ keyword, schemaCode }) => (0, codegen_1.str) `should be ${KWDs[keyword].okStr} ${schemaCode}`,
    params: ({ keyword, schemaCode }) => (0, codegen_1._) `{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`,
};
exports.formatLimitDefinition = {
    keyword: Object.keys(KWDs),
    type: "string",
    schemaType: "string",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, schemaCode, keyword, it } = cxt;
        const { opts, self } = it;
        if (!opts.validateFormats)
            return;
        const fCxt = new ajv_1.KeywordCxt(it, self.RULES.all.format.definition, "format");
        if (fCxt.$data)
            validate$DataFormat();
        else
            validateFormat();
        function validate$DataFormat() {
            const fmts = gen.scopeValue("formats", {
                ref: self.formats,
                code: opts.code.formats,
            });
            const fmt = gen.const("fmt", (0, codegen_1._) `${fmts}[${fCxt.schemaCode}]`);
            cxt.fail$data((0, codegen_1.or)((0, codegen_1._) `typeof ${fmt} != "object"`, (0, codegen_1._) `${fmt} instanceof RegExp`, (0, codegen_1._) `typeof ${fmt}.compare != "function"`, compareCode(fmt)));
        }
        function validateFormat() {
            const format = fCxt.schema;
            const fmtDef = self.formats[format];
            if (!fmtDef || fmtDef === true)
                return;
            if (typeof fmtDef != "object" ||
                fmtDef instanceof RegExp ||
                typeof fmtDef.compare != "function") {
                throw new Error(`"${keyword}": format "${format}" does not define "compare" function`);
            }
            const fmt = gen.scopeValue("formats", {
                key: format,
                ref: fmtDef,
                code: opts.code.formats ? (0, codegen_1._) `${opts.code.formats}${(0, codegen_1.getProperty)(format)}` : undefined,
            });
            cxt.fail$data(compareCode(fmt));
        }
        function compareCode(fmt) {
            return (0, codegen_1._) `${fmt}.compare(${data}, ${schemaCode}) ${KWDs[keyword].fail} 0`;
        }
    },
    dependencies: ["format"],
};
const formatLimitPlugin = (ajv) => {
    ajv.addKeyword(exports.formatLimitDefinition);
    return ajv;
};
exports["default"] = formatLimitPlugin;
//# sourceMappingURL=limit.js.map

/***/ }),

/***/ 2210:
/***/ ((module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv2020 = void 0;
const core_1 = __nccwpck_require__(3893);
const draft2020_1 = __nccwpck_require__(4298);
const discriminator_1 = __nccwpck_require__(8886);
const json_schema_2020_12_1 = __nccwpck_require__(3995);
const META_SCHEMA_ID = "https://json-schema.org/draft/2020-12/schema";
class Ajv2020 extends core_1.default {
    constructor(opts = {}) {
        super({
            ...opts,
            dynamicRef: true,
            next: true,
            unevaluated: true,
        });
    }
    _addVocabularies() {
        super._addVocabularies();
        draft2020_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
            this.addKeyword(discriminator_1.default);
    }
    _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        const { $data, meta } = this.opts;
        if (!meta)
            return;
        json_schema_2020_12_1.default.call(this, $data);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
    }
    defaultMeta() {
        return (this.opts.defaultMeta =
            super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : undefined));
    }
}
exports.Ajv2020 = Ajv2020;
module.exports = exports = Ajv2020;
module.exports.Ajv2020 = Ajv2020;
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports["default"] = Ajv2020;
var validate_1 = __nccwpck_require__(7881);
Object.defineProperty(exports, "KeywordCxt", ({ enumerable: true, get: function () { return validate_1.KeywordCxt; } }));
var codegen_1 = __nccwpck_require__(1436);
Object.defineProperty(exports, "_", ({ enumerable: true, get: function () { return codegen_1._; } }));
Object.defineProperty(exports, "str", ({ enumerable: true, get: function () { return codegen_1.str; } }));
Object.defineProperty(exports, "stringify", ({ enumerable: true, get: function () { return codegen_1.stringify; } }));
Object.defineProperty(exports, "nil", ({ enumerable: true, get: function () { return codegen_1.nil; } }));
Object.defineProperty(exports, "Name", ({ enumerable: true, get: function () { return codegen_1.Name; } }));
Object.defineProperty(exports, "CodeGen", ({ enumerable: true, get: function () { return codegen_1.CodeGen; } }));
var validation_error_1 = __nccwpck_require__(3021);
Object.defineProperty(exports, "ValidationError", ({ enumerable: true, get: function () { return validation_error_1.default; } }));
var ref_error_1 = __nccwpck_require__(3162);
Object.defineProperty(exports, "MissingRefError", ({ enumerable: true, get: function () { return ref_error_1.default; } }));
//# sourceMappingURL=2020.js.map

/***/ }),

/***/ 2463:
/***/ ((module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
const core_1 = __nccwpck_require__(3893);
const draft7_1 = __nccwpck_require__(9941);
const discriminator_1 = __nccwpck_require__(8886);
const draft7MetaSchema = __nccwpck_require__(2079);
const META_SUPPORT_DATA = ["/properties"];
const META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
class Ajv extends core_1.default {
    _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
            this.addKeyword(discriminator_1.default);
    }
    _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
            return;
        const metaSchema = this.opts.$data
            ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA)
            : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
    }
    defaultMeta() {
        return (this.opts.defaultMeta =
            super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : undefined));
    }
}
exports.Ajv = Ajv;
module.exports = exports = Ajv;
module.exports.Ajv = Ajv;
Object.defineProperty(exports, "__esModule", ({ value: true }));
exports["default"] = Ajv;
var validate_1 = __nccwpck_require__(7881);
Object.defineProperty(exports, "KeywordCxt", ({ enumerable: true, get: function () { return validate_1.KeywordCxt; } }));
var codegen_1 = __nccwpck_require__(1436);
Object.defineProperty(exports, "_", ({ enumerable: true, get: function () { return codegen_1._; } }));
Object.defineProperty(exports, "str", ({ enumerable: true, get: function () { return codegen_1.str; } }));
Object.defineProperty(exports, "stringify", ({ enumerable: true, get: function () { return codegen_1.stringify; } }));
Object.defineProperty(exports, "nil", ({ enumerable: true, get: function () { return codegen_1.nil; } }));
Object.defineProperty(exports, "Name", ({ enumerable: true, get: function () { return codegen_1.Name; } }));
Object.defineProperty(exports, "CodeGen", ({ enumerable: true, get: function () { return codegen_1.CodeGen; } }));
var validation_error_1 = __nccwpck_require__(3021);
Object.defineProperty(exports, "ValidationError", ({ enumerable: true, get: function () { return validation_error_1.default; } }));
var ref_error_1 = __nccwpck_require__(3162);
Object.defineProperty(exports, "MissingRefError", ({ enumerable: true, get: function () { return ref_error_1.default; } }));
//# sourceMappingURL=ajv.js.map

/***/ }),

/***/ 567:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
class _CodeOrName {
}
exports._CodeOrName = _CodeOrName;
exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
class Name extends _CodeOrName {
    constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
            throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
    }
    toString() {
        return this.str;
    }
    emptyStr() {
        return false;
    }
    get names() {
        return { [this.str]: 1 };
    }
}
exports.Name = Name;
class _Code extends _CodeOrName {
    constructor(code) {
        super();
        this._items = typeof code === "string" ? [code] : code;
    }
    toString() {
        return this.str;
    }
    emptyStr() {
        if (this._items.length > 1)
            return false;
        const item = this._items[0];
        return item === "" || item === '""';
    }
    get str() {
        var _a;
        return ((_a = this._str) !== null && _a !== void 0 ? _a : (this._str = this._items.reduce((s, c) => `${s}${c}`, "")));
    }
    get names() {
        var _a;
        return ((_a = this._names) !== null && _a !== void 0 ? _a : (this._names = this._items.reduce((names, c) => {
            if (c instanceof Name)
                names[c.str] = (names[c.str] || 0) + 1;
            return names;
        }, {})));
    }
}
exports._Code = _Code;
exports.nil = new _Code("");
function _(strs, ...args) {
    const code = [strs[0]];
    let i = 0;
    while (i < args.length) {
        addCodeArg(code, args[i]);
        code.push(strs[++i]);
    }
    return new _Code(code);
}
exports._ = _;
const plus = new _Code("+");
function str(strs, ...args) {
    const expr = [safeStringify(strs[0])];
    let i = 0;
    while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
    }
    optimize(expr);
    return new _Code(expr);
}
exports.str = str;
function addCodeArg(code, arg) {
    if (arg instanceof _Code)
        code.push(...arg._items);
    else if (arg instanceof Name)
        code.push(arg);
    else
        code.push(interpolate(arg));
}
exports.addCodeArg = addCodeArg;
function optimize(expr) {
    let i = 1;
    while (i < expr.length - 1) {
        if (expr[i] === plus) {
            const res = mergeExprItems(expr[i - 1], expr[i + 1]);
            if (res !== undefined) {
                expr.splice(i - 1, 3, res);
                continue;
            }
            expr[i++] = "+";
        }
        i++;
    }
}
function mergeExprItems(a, b) {
    if (b === '""')
        return a;
    if (a === '""')
        return b;
    if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
            return;
        if (typeof b != "string")
            return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
            return a.slice(0, -1) + b.slice(1);
        return;
    }
    if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
    return;
}
function strConcat(c1, c2) {
    return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str `${c1}${c2}`;
}
exports.strConcat = strConcat;
// TODO do not allow arrays here
function interpolate(x) {
    return typeof x == "number" || typeof x == "boolean" || x === null
        ? x
        : safeStringify(Array.isArray(x) ? x.join(",") : x);
}
function stringify(x) {
    return new _Code(safeStringify(x));
}
exports.stringify = stringify;
function safeStringify(x) {
    return JSON.stringify(x)
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");
}
exports.safeStringify = safeStringify;
function getProperty(key) {
    return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _ `[${key}]`;
}
exports.getProperty = getProperty;
//Does best effort to format the name properly
function getEsmExportName(key) {
    if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
    }
    throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
}
exports.getEsmExportName = getEsmExportName;
function regexpCode(rx) {
    return new _Code(rx.toString());
}
exports.regexpCode = regexpCode;
//# sourceMappingURL=code.js.map

/***/ }),

/***/ 1436:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
const code_1 = __nccwpck_require__(567);
const scope_1 = __nccwpck_require__(7788);
var code_2 = __nccwpck_require__(567);
Object.defineProperty(exports, "_", ({ enumerable: true, get: function () { return code_2._; } }));
Object.defineProperty(exports, "str", ({ enumerable: true, get: function () { return code_2.str; } }));
Object.defineProperty(exports, "strConcat", ({ enumerable: true, get: function () { return code_2.strConcat; } }));
Object.defineProperty(exports, "nil", ({ enumerable: true, get: function () { return code_2.nil; } }));
Object.defineProperty(exports, "getProperty", ({ enumerable: true, get: function () { return code_2.getProperty; } }));
Object.defineProperty(exports, "stringify", ({ enumerable: true, get: function () { return code_2.stringify; } }));
Object.defineProperty(exports, "regexpCode", ({ enumerable: true, get: function () { return code_2.regexpCode; } }));
Object.defineProperty(exports, "Name", ({ enumerable: true, get: function () { return code_2.Name; } }));
var scope_2 = __nccwpck_require__(7788);
Object.defineProperty(exports, "Scope", ({ enumerable: true, get: function () { return scope_2.Scope; } }));
Object.defineProperty(exports, "ValueScope", ({ enumerable: true, get: function () { return scope_2.ValueScope; } }));
Object.defineProperty(exports, "ValueScopeName", ({ enumerable: true, get: function () { return scope_2.ValueScopeName; } }));
Object.defineProperty(exports, "varKinds", ({ enumerable: true, get: function () { return scope_2.varKinds; } }));
exports.operators = {
    GT: new code_1._Code(">"),
    GTE: new code_1._Code(">="),
    LT: new code_1._Code("<"),
    LTE: new code_1._Code("<="),
    EQ: new code_1._Code("==="),
    NEQ: new code_1._Code("!=="),
    NOT: new code_1._Code("!"),
    OR: new code_1._Code("||"),
    AND: new code_1._Code("&&"),
    ADD: new code_1._Code("+"),
};
class Node {
    optimizeNodes() {
        return this;
    }
    optimizeNames(_names, _constants) {
        return this;
    }
}
class Def extends Node {
    constructor(varKind, name, rhs) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.rhs = rhs;
    }
    render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === undefined ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
    }
    optimizeNames(names, constants) {
        if (!names[this.name.str])
            return;
        if (this.rhs)
            this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
    }
    get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
    }
}
class Assign extends Node {
    constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
    }
    render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
    }
    optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
            return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
    }
    get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
    }
}
class AssignOp extends Assign {
    constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
    }
    render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
    }
}
class Label extends Node {
    constructor(label) {
        super();
        this.label = label;
        this.names = {};
    }
    render({ _n }) {
        return `${this.label}:` + _n;
    }
}
class Break extends Node {
    constructor(label) {
        super();
        this.label = label;
        this.names = {};
    }
    render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
    }
}
class Throw extends Node {
    constructor(error) {
        super();
        this.error = error;
    }
    render({ _n }) {
        return `throw ${this.error};` + _n;
    }
    get names() {
        return this.error.names;
    }
}
class AnyCode extends Node {
    constructor(code) {
        super();
        this.code = code;
    }
    render({ _n }) {
        return `${this.code};` + _n;
    }
    optimizeNodes() {
        return `${this.code}` ? this : undefined;
    }
    optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
    }
    get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
    }
}
class ParentNode extends Node {
    constructor(nodes = []) {
        super();
        this.nodes = nodes;
    }
    render(opts) {
        return this.nodes.reduce((code, n) => code + n.render(opts), "");
    }
    optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
            const n = nodes[i].optimizeNodes();
            if (Array.isArray(n))
                nodes.splice(i, 1, ...n);
            else if (n)
                nodes[i] = n;
            else
                nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : undefined;
    }
    optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
            // iterating backwards improves 1-pass optimization
            const n = nodes[i];
            if (n.optimizeNames(names, constants))
                continue;
            subtractNames(names, n.names);
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : undefined;
    }
    get names() {
        return this.nodes.reduce((names, n) => addNames(names, n.names), {});
    }
}
class BlockNode extends ParentNode {
    render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
    }
}
class Root extends ParentNode {
}
class Else extends BlockNode {
}
Else.kind = "else";
class If extends BlockNode {
    constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
    }
    render(opts) {
        let code = `if(${this.condition})` + super.render(opts);
        if (this.else)
            code += "else " + this.else.render(opts);
        return code;
    }
    optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
            return this.nodes; // else is ignored here
        let e = this.else;
        if (e) {
            const ns = e.optimizeNodes();
            e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
            if (cond === false)
                return e instanceof If ? e : e.nodes;
            if (this.nodes.length)
                return this;
            return new If(not(cond), e instanceof If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
            return undefined;
        return this;
    }
    optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
            return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
    }
    get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
            addNames(names, this.else.names);
        return names;
    }
}
If.kind = "if";
class For extends BlockNode {
}
For.kind = "for";
class ForLoop extends For {
    constructor(iteration) {
        super();
        this.iteration = iteration;
    }
    render(opts) {
        return `for(${this.iteration})` + super.render(opts);
    }
    optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
            return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
    }
    get names() {
        return addNames(super.names, this.iteration.names);
    }
}
class ForRange extends For {
    constructor(varKind, name, from, to) {
        super();
        this.varKind = varKind;
        this.name = name;
        this.from = from;
        this.to = to;
    }
    render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name, from, to } = this;
        return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
    }
    get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
    }
}
class ForIter extends For {
    constructor(loop, varKind, name, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name;
        this.iterable = iterable;
    }
    render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
    }
    optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
            return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
    }
    get names() {
        return addNames(super.names, this.iterable.names);
    }
}
class Func extends BlockNode {
    constructor(name, args, async) {
        super();
        this.name = name;
        this.args = args;
        this.async = async;
    }
    render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
    }
}
Func.kind = "func";
class Return extends ParentNode {
    render(opts) {
        return "return " + super.render(opts);
    }
}
Return.kind = "return";
class Try extends BlockNode {
    render(opts) {
        let code = "try" + super.render(opts);
        if (this.catch)
            code += this.catch.render(opts);
        if (this.finally)
            code += this.finally.render(opts);
        return code;
    }
    optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
    }
    optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
    }
    get names() {
        const names = super.names;
        if (this.catch)
            addNames(names, this.catch.names);
        if (this.finally)
            addNames(names, this.finally.names);
        return names;
    }
}
class Catch extends BlockNode {
    constructor(error) {
        super();
        this.error = error;
    }
    render(opts) {
        return `catch(${this.error})` + super.render(opts);
    }
}
Catch.kind = "catch";
class Finally extends BlockNode {
    render(opts) {
        return "finally" + super.render(opts);
    }
}
Finally.kind = "finally";
class CodeGen {
    constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
    }
    toString() {
        return this._root.render(this.opts);
    }
    // returns unique name in the internal scope
    name(prefix) {
        return this._scope.name(prefix);
    }
    // reserves unique name in the external scope
    scopeName(prefix) {
        return this._extScope.name(prefix);
    }
    // reserves unique name in the external scope and assigns value to it
    scopeValue(prefixOrName, value) {
        const name = this._extScope.value(prefixOrName, value);
        const vs = this._values[name.prefix] || (this._values[name.prefix] = new Set());
        vs.add(name);
        return name;
    }
    getScopeValue(prefix, keyOrRef) {
        return this._extScope.getValue(prefix, keyOrRef);
    }
    // return code that assigns values in the external scope to the names that are used internally
    // (same names that were returned by gen.scopeName or gen.scopeValue)
    scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
    }
    scopeCode() {
        return this._extScope.scopeCode(this._values);
    }
    _def(varKind, nameOrPrefix, rhs, constant) {
        const name = this._scope.toName(nameOrPrefix);
        if (rhs !== undefined && constant)
            this._constants[name.str] = rhs;
        this._leafNode(new Def(varKind, name, rhs));
        return name;
    }
    // `const` declaration (`var` in es5 mode)
    const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
    }
    // `let` declaration with optional assignment (`var` in es5 mode)
    let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
    }
    // `var` declaration with optional assignment
    var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
    }
    // assignment code
    assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
    }
    // `+=` code
    add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
    }
    // appends passed SafeExpr to code or executes Block
    code(c) {
        if (typeof c == "function")
            c();
        else if (c !== code_1.nil)
            this._leafNode(new AnyCode(c));
        return this;
    }
    // returns code for object literal for the passed argument list of key-value pairs
    object(...keyValues) {
        const code = ["{"];
        for (const [key, value] of keyValues) {
            if (code.length > 1)
                code.push(",");
            code.push(key);
            if (key !== value || this.opts.es5) {
                code.push(":");
                (0, code_1.addCodeArg)(code, value);
            }
        }
        code.push("}");
        return new code_1._Code(code);
    }
    // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
    if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
            this.code(thenBody).else().code(elseBody).endIf();
        }
        else if (thenBody) {
            this.code(thenBody).endIf();
        }
        else if (elseBody) {
            throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
    }
    // `else if` clause - invalid without `if` or after `else` clauses
    elseIf(condition) {
        return this._elseNode(new If(condition));
    }
    // `else` clause - only valid after `if` or `else if` clauses
    else() {
        return this._elseNode(new Else());
    }
    // end `if` statement (needed if gen.if was used only with condition)
    endIf() {
        return this._endBlockNode(If, Else);
    }
    _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
            this.code(forBody).endFor();
        return this;
    }
    // a generic `for` clause (or statement if `forBody` is passed)
    for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
    }
    // `for` statement for a range of values
    forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
    }
    // `for-of` statement (in es5 mode replace with a normal for loop)
    forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
            const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
            return this.forRange("_i", 0, (0, code_1._) `${arr}.length`, (i) => {
                this.var(name, (0, code_1._) `${arr}[${i}]`);
                forBody(name);
            });
        }
        return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
    }
    // `for-in` statement.
    // With option `ownProperties` replaced with a `for-of` loop for object keys
    forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
            return this.forOf(nameOrPrefix, (0, code_1._) `Object.keys(${obj})`, forBody);
        }
        const name = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
    }
    // end `for` loop
    endFor() {
        return this._endBlockNode(For);
    }
    // `label` statement
    label(label) {
        return this._leafNode(new Label(label));
    }
    // `break` statement
    break(label) {
        return this._leafNode(new Break(label));
    }
    // `return` statement
    return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
            throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
    }
    // `try` statement
    try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
            throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
            const error = this.name("e");
            this._currNode = node.catch = new Catch(error);
            catchCode(error);
        }
        if (finallyCode) {
            this._currNode = node.finally = new Finally();
            this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
    }
    // `throw` statement
    throw(error) {
        return this._leafNode(new Throw(error));
    }
    // start self-balancing block
    block(body, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body)
            this.code(body).endBlock(nodeCount);
        return this;
    }
    // end the current self-balancing block
    endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === undefined)
            throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || (nodeCount !== undefined && toClose !== nodeCount)) {
            throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
    }
    // `function` heading (or definition if funcBody is passed)
    func(name, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name, args, async));
        if (funcBody)
            this.code(funcBody).endFunc();
        return this;
    }
    // end function definition
    endFunc() {
        return this._endBlockNode(Func);
    }
    optimize(n = 1) {
        while (n-- > 0) {
            this._root.optimizeNodes();
            this._root.optimizeNames(this._root.names, this._constants);
        }
    }
    _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
    }
    _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
    }
    _endBlockNode(N1, N2) {
        const n = this._currNode;
        if (n instanceof N1 || (N2 && n instanceof N2)) {
            this._nodes.pop();
            return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
    }
    _elseNode(node) {
        const n = this._currNode;
        if (!(n instanceof If)) {
            throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n.else = node;
        return this;
    }
    get _root() {
        return this._nodes[0];
    }
    get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
    }
    set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
    }
}
exports.CodeGen = CodeGen;
function addNames(names, from) {
    for (const n in from)
        names[n] = (names[n] || 0) + (from[n] || 0);
    return names;
}
function addExprNames(names, from) {
    return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
}
function optimizeExpr(expr, names, constants) {
    if (expr instanceof code_1.Name)
        return replaceName(expr);
    if (!canOptimize(expr))
        return expr;
    return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
            c = replaceName(c);
        if (c instanceof code_1._Code)
            items.push(...c._items);
        else
            items.push(c);
        return items;
    }, []));
    function replaceName(n) {
        const c = constants[n.str];
        if (c === undefined || names[n.str] !== 1)
            return n;
        delete names[n.str];
        return c;
    }
    function canOptimize(e) {
        return (e instanceof code_1._Code &&
            e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== undefined));
    }
}
function subtractNames(names, from) {
    for (const n in from)
        names[n] = (names[n] || 0) - (from[n] || 0);
}
function not(x) {
    return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._) `!${par(x)}`;
}
exports.not = not;
const andCode = mappend(exports.operators.AND);
// boolean AND (&&) expression with the passed arguments
function and(...args) {
    return args.reduce(andCode);
}
exports.and = and;
const orCode = mappend(exports.operators.OR);
// boolean OR (||) expression with the passed arguments
function or(...args) {
    return args.reduce(orCode);
}
exports.or = or;
function mappend(op) {
    return (x, y) => (x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._) `${par(x)} ${op} ${par(y)}`);
}
function par(x) {
    return x instanceof code_1.Name ? x : (0, code_1._) `(${x})`;
}
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 7788:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
const code_1 = __nccwpck_require__(567);
class ValueError extends Error {
    constructor(name) {
        super(`CodeGen: "code" for ${name} not defined`);
        this.value = name.value;
    }
}
var UsedValueState;
(function (UsedValueState) {
    UsedValueState[UsedValueState["Started"] = 0] = "Started";
    UsedValueState[UsedValueState["Completed"] = 1] = "Completed";
})(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
exports.varKinds = {
    const: new code_1.Name("const"),
    let: new code_1.Name("let"),
    var: new code_1.Name("var"),
};
class Scope {
    constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
    }
    toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
    }
    name(prefix) {
        return new code_1.Name(this._newName(prefix));
    }
    _newName(prefix) {
        const ng = this._names[prefix] || this._nameGroup(prefix);
        return `${prefix}${ng.index++}`;
    }
    _nameGroup(prefix) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || (this._prefixes && !this._prefixes.has(prefix))) {
            throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
        }
        return (this._names[prefix] = { prefix, index: 0 });
    }
}
exports.Scope = Scope;
class ValueScopeName extends code_1.Name {
    constructor(prefix, nameStr) {
        super(nameStr);
        this.prefix = prefix;
    }
    setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._) `.${new code_1.Name(property)}[${itemIndex}]`;
    }
}
exports.ValueScopeName = ValueScopeName;
const line = (0, code_1._) `\n`;
class ValueScope extends Scope {
    constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
    }
    get() {
        return this._scope;
    }
    name(prefix) {
        return new ValueScopeName(prefix, this._newName(prefix));
    }
    value(nameOrPrefix, value) {
        var _a;
        if (value.ref === undefined)
            throw new Error("CodeGen: ref must be passed in value");
        const name = this.toName(nameOrPrefix);
        const { prefix } = name;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix];
        if (vs) {
            const _name = vs.get(valueKey);
            if (_name)
                return _name;
        }
        else {
            vs = this._values[prefix] = new Map();
        }
        vs.set(valueKey, name);
        const s = this._scope[prefix] || (this._scope[prefix] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name.setValue(value, { property: prefix, itemIndex });
        return name;
    }
    getValue(prefix, keyOrRef) {
        const vs = this._values[prefix];
        if (!vs)
            return;
        return vs.get(keyOrRef);
    }
    scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name) => {
            if (name.scopePath === undefined)
                throw new Error(`CodeGen: name "${name}" has no value`);
            return (0, code_1._) `${scopeName}${name.scopePath}`;
        });
    }
    scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name) => {
            if (name.value === undefined)
                throw new Error(`CodeGen: name "${name}" has no value`);
            return name.value.code;
        }, usedValues, getCode);
    }
    _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code = code_1.nil;
        for (const prefix in values) {
            const vs = values[prefix];
            if (!vs)
                continue;
            const nameSet = (usedValues[prefix] = usedValues[prefix] || new Map());
            vs.forEach((name) => {
                if (nameSet.has(name))
                    return;
                nameSet.set(name, UsedValueState.Started);
                let c = valueCode(name);
                if (c) {
                    const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
                    code = (0, code_1._) `${code}${def} ${name} = ${c};${this.opts._n}`;
                }
                else if ((c = getCode === null || getCode === void 0 ? void 0 : getCode(name))) {
                    code = (0, code_1._) `${code}${c}${this.opts._n}`;
                }
                else {
                    throw new ValueError(name);
                }
                nameSet.set(name, UsedValueState.Completed);
            });
        }
        return code;
    }
}
exports.ValueScope = ValueScope;
//# sourceMappingURL=scope.js.map

/***/ }),

/***/ 1283:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const names_1 = __nccwpck_require__(630);
exports.keywordError = {
    message: ({ keyword }) => (0, codegen_1.str) `must pass "${keyword}" keyword validation`,
};
exports.keyword$DataError = {
    message: ({ keyword, schemaType }) => schemaType
        ? (0, codegen_1.str) `"${keyword}" keyword must be ${schemaType} ($data)`
        : (0, codegen_1.str) `"${keyword}" keyword is invalid ($data)`,
};
function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
    const { it } = cxt;
    const { gen, compositeRule, allErrors } = it;
    const errObj = errorObjectCode(cxt, error, errorPaths);
    if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : (compositeRule || allErrors)) {
        addError(gen, errObj);
    }
    else {
        returnErrors(it, (0, codegen_1._) `[${errObj}]`);
    }
}
exports.reportError = reportError;
function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
    const { it } = cxt;
    const { gen, compositeRule, allErrors } = it;
    const errObj = errorObjectCode(cxt, error, errorPaths);
    addError(gen, errObj);
    if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
    }
}
exports.reportExtraError = reportExtraError;
function resetErrorsCount(gen, errsCount) {
    gen.assign(names_1.default.errors, errsCount);
    gen.if((0, codegen_1._) `${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._) `${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
}
exports.resetErrorsCount = resetErrorsCount;
function extendErrors({ gen, keyword, schemaValue, data, errsCount, it, }) {
    /* istanbul ignore if */
    if (errsCount === undefined)
        throw new Error("ajv implementation error");
    const err = gen.name("err");
    gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._) `${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._) `${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._) `${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._) `${err}.schemaPath`, (0, codegen_1.str) `${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
            gen.assign((0, codegen_1._) `${err}.schema`, schemaValue);
            gen.assign((0, codegen_1._) `${err}.data`, data);
        }
    });
}
exports.extendErrors = extendErrors;
function addError(gen, errObj) {
    const err = gen.const("err", errObj);
    gen.if((0, codegen_1._) `${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._) `[${err}]`), (0, codegen_1._) `${names_1.default.vErrors}.push(${err})`);
    gen.code((0, codegen_1._) `${names_1.default.errors}++`);
}
function returnErrors(it, errs) {
    const { gen, validateName, schemaEnv } = it;
    if (schemaEnv.$async) {
        gen.throw((0, codegen_1._) `new ${it.ValidationError}(${errs})`);
    }
    else {
        gen.assign((0, codegen_1._) `${validateName}.errors`, errs);
        gen.return(false);
    }
}
const E = {
    keyword: new codegen_1.Name("keyword"),
    schemaPath: new codegen_1.Name("schemaPath"), // also used in JTD errors
    params: new codegen_1.Name("params"),
    propertyName: new codegen_1.Name("propertyName"),
    message: new codegen_1.Name("message"),
    schema: new codegen_1.Name("schema"),
    parentSchema: new codegen_1.Name("parentSchema"),
};
function errorObjectCode(cxt, error, errorPaths) {
    const { createErrors } = cxt.it;
    if (createErrors === false)
        return (0, codegen_1._) `{}`;
    return errorObject(cxt, error, errorPaths);
}
function errorObject(cxt, error, errorPaths = {}) {
    const { gen, it } = cxt;
    const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths),
    ];
    extraErrorProps(cxt, error, keyValues);
    return gen.object(...keyValues);
}
function errorInstancePath({ errorPath }, { instancePath }) {
    const instPath = instancePath
        ? (0, codegen_1.str) `${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}`
        : errorPath;
    return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
}
function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
    let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str) `${errSchemaPath}/${keyword}`;
    if (schemaPath) {
        schPath = (0, codegen_1.str) `${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
    }
    return [E.schemaPath, schPath];
}
function extraErrorProps(cxt, { params, message }, keyValues) {
    const { keyword, data, schemaValue, it } = cxt;
    const { opts, propertyName, topSchemaRef, schemaPath } = it;
    keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._) `{}`]);
    if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
    }
    if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._) `${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
    }
    if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
}
//# sourceMappingURL=errors.js.map

/***/ }),

/***/ 2718:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
const codegen_1 = __nccwpck_require__(1436);
const validation_error_1 = __nccwpck_require__(3021);
const names_1 = __nccwpck_require__(630);
const resolve_1 = __nccwpck_require__(4090);
const util_1 = __nccwpck_require__(4464);
const validate_1 = __nccwpck_require__(7881);
class SchemaEnv {
    constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
            schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
    }
}
exports.SchemaEnv = SchemaEnv;
// let codeSize = 0
// let nodeCount = 0
// Compiles schema in SchemaEnv
function compileSchema(sch) {
    // TODO refactor - remove compilations
    const _sch = getCompilingSchema.call(this, sch);
    if (_sch)
        return _sch;
    const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId); // TODO if getFullPath removed 1 tests fails
    const { es5, lines } = this.opts.code;
    const { ownProperties } = this.opts;
    const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
    let _ValidationError;
    if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
            ref: validation_error_1.default,
            code: (0, codegen_1._) `require("ajv/dist/runtime/validation_error").default`,
        });
    }
    const validateName = gen.scopeName("validate");
    sch.validateName = validateName;
    const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil], // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true
            ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) }
            : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._) `""`,
        opts: this.opts,
        self: this,
    };
    let sourceCode;
    try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        // gen.optimize(1)
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        // console.log((codeSize += sourceCode.length), (nodeCount += gen.nodeCount))
        if (this.opts.code.process)
            sourceCode = this.opts.code.process(sourceCode, sch);
        // console.log("\n\n\n *** \n", sourceCode)
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate });
        validate.errors = null;
        validate.schema = sch.schema;
        validate.schemaEnv = sch;
        if (sch.$async)
            validate.$async = true;
        if (this.opts.code.source === true) {
            validate.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
            const { props, items } = schemaCxt;
            validate.evaluated = {
                props: props instanceof codegen_1.Name ? undefined : props,
                items: items instanceof codegen_1.Name ? undefined : items,
                dynamicProps: props instanceof codegen_1.Name,
                dynamicItems: items instanceof codegen_1.Name,
            };
            if (validate.source)
                validate.source.evaluated = (0, codegen_1.stringify)(validate.evaluated);
        }
        sch.validate = validate;
        return sch;
    }
    catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
            this.logger.error("Error compiling schema, function code:", sourceCode);
        // console.log("\n\n\n *** \n", sourceCode, this.opts)
        throw e;
    }
    finally {
        this._compilations.delete(sch);
    }
}
exports.compileSchema = compileSchema;
function resolveRef(root, baseId, ref) {
    var _a;
    ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
    const schOrFunc = root.refs[ref];
    if (schOrFunc)
        return schOrFunc;
    let _sch = resolve.call(this, root, ref);
    if (_sch === undefined) {
        const schema = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref]; // TODO maybe localRefs should hold SchemaEnv
        const { schemaId } = this.opts;
        if (schema)
            _sch = new SchemaEnv({ schema, schemaId, root, baseId });
    }
    if (_sch === undefined)
        return;
    return (root.refs[ref] = inlineOrCompile.call(this, _sch));
}
exports.resolveRef = resolveRef;
function inlineOrCompile(sch) {
    if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
    return sch.validate ? sch : compileSchema.call(this, sch);
}
// Index of schema compilation in the currently compiled list
function getCompilingSchema(schEnv) {
    for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
            return sch;
    }
}
exports.getCompilingSchema = getCompilingSchema;
function sameSchemaEnv(s1, s2) {
    return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
}
// resolve and compile the references ($ref)
// TODO returns AnySchemaObject (if the schema can be inlined) or validation function
function resolve(root, // information about the root schema for the current schema
ref // reference to resolve
) {
    let sch;
    while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
    return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
}
// Resolve schema, its root and baseId
function resolveSchema(root, // root object with properties schema, refs TODO below SchemaEnv is assigned to it
ref // reference to resolve
) {
    const p = this.opts.uriResolver.parse(ref);
    const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
    let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, undefined);
    // TODO `Object.keys(root.schema).length > 0` should not be needed - but removing breaks 2 tests
    if (Object.keys(root.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root);
    }
    const id = (0, resolve_1.normalizeId)(refPath);
    const schOrRef = this.refs[id] || this.schemas[id];
    if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
            return;
        return getJsonPointer.call(this, p, sch);
    }
    if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
    if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
    if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
            baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root, baseId });
    }
    return getJsonPointer.call(this, p, schOrRef);
}
exports.resolveSchema = resolveSchema;
const PREVENT_SCOPE_CHANGE = new Set([
    "properties",
    "patternProperties",
    "enum",
    "dependencies",
    "definitions",
]);
function getJsonPointer(parsedRef, { baseId, schema, root }) {
    var _a;
    if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
    for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
            return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === undefined)
            return;
        schema = partSchema;
        // TODO PREVENT_SCOPE_CHANGE could be defined in keyword def?
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
            baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
    }
    let env;
    if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root, $ref);
    }
    // even though resolution failed we need to return SchemaEnv to throw exception
    // so that compileAsync loads missing schema.
    const { schemaId } = this.opts;
    env = env || new SchemaEnv({ schema, schemaId, root, baseId });
    if (env.schema !== env.root.schema)
        return env;
    return undefined;
}
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 630:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const names = {
    // validation function arguments
    data: new codegen_1.Name("data"), // data passed to validation function
    // args passed from referencing schema
    valCxt: new codegen_1.Name("valCxt"), // validation/data context - should not be used directly, it is destructured to the names below
    instancePath: new codegen_1.Name("instancePath"),
    parentData: new codegen_1.Name("parentData"),
    parentDataProperty: new codegen_1.Name("parentDataProperty"),
    rootData: new codegen_1.Name("rootData"), // root data - same as the data passed to the first/top validation function
    dynamicAnchors: new codegen_1.Name("dynamicAnchors"), // used to support recursiveRef and dynamicRef
    // function scoped variables
    vErrors: new codegen_1.Name("vErrors"), // null or array of validation errors
    errors: new codegen_1.Name("errors"), // counter of validation errors
    this: new codegen_1.Name("this"),
    // "globals"
    self: new codegen_1.Name("self"),
    scope: new codegen_1.Name("scope"),
    // JTD serialize/parse name for JSON string and position
    json: new codegen_1.Name("json"),
    jsonPos: new codegen_1.Name("jsonPos"),
    jsonLen: new codegen_1.Name("jsonLen"),
    jsonPart: new codegen_1.Name("jsonPart"),
};
exports["default"] = names;
//# sourceMappingURL=names.js.map

/***/ }),

/***/ 3162:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const resolve_1 = __nccwpck_require__(4090);
class MissingRefError extends Error {
    constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
    }
}
exports["default"] = MissingRefError;
//# sourceMappingURL=ref_error.js.map

/***/ }),

/***/ 4090:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
const util_1 = __nccwpck_require__(4464);
const equal = __nccwpck_require__(3430);
const traverse = __nccwpck_require__(1167);
// TODO refactor to use keyword definitions
const SIMPLE_INLINED = new Set([
    "type",
    "format",
    "pattern",
    "maxLength",
    "minLength",
    "maxProperties",
    "minProperties",
    "maxItems",
    "minItems",
    "maximum",
    "minimum",
    "uniqueItems",
    "multipleOf",
    "required",
    "enum",
    "const",
]);
function inlineRef(schema, limit = true) {
    if (typeof schema == "boolean")
        return true;
    if (limit === true)
        return !hasRef(schema);
    if (!limit)
        return false;
    return countKeys(schema) <= limit;
}
exports.inlineRef = inlineRef;
const REF_KEYWORDS = new Set([
    "$ref",
    "$recursiveRef",
    "$recursiveAnchor",
    "$dynamicRef",
    "$dynamicAnchor",
]);
function hasRef(schema) {
    for (const key in schema) {
        if (REF_KEYWORDS.has(key))
            return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
            return true;
        if (typeof sch == "object" && hasRef(sch))
            return true;
    }
    return false;
}
function countKeys(schema) {
    let count = 0;
    for (const key in schema) {
        if (key === "$ref")
            return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
            continue;
        if (typeof schema[key] == "object") {
            (0, util_1.eachItem)(schema[key], (sch) => (count += countKeys(sch)));
        }
        if (count === Infinity)
            return Infinity;
    }
    return count;
}
function getFullPath(resolver, id = "", normalize) {
    if (normalize !== false)
        id = normalizeId(id);
    const p = resolver.parse(id);
    return _getFullPath(resolver, p);
}
exports.getFullPath = getFullPath;
function _getFullPath(resolver, p) {
    const serialized = resolver.serialize(p);
    return serialized.split("#")[0] + "#";
}
exports._getFullPath = _getFullPath;
const TRAILING_SLASH_HASH = /#\/?$/;
function normalizeId(id) {
    return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
}
exports.normalizeId = normalizeId;
function resolveUrl(resolver, baseId, id) {
    id = normalizeId(id);
    return resolver.resolve(baseId, id);
}
exports.resolveUrl = resolveUrl;
const ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
function getSchemaRefs(schema, baseId) {
    if (typeof schema == "boolean")
        return {};
    const { schemaId, uriResolver } = this.opts;
    const schId = normalizeId(schema[schemaId] || baseId);
    const baseIds = { "": schId };
    const pathPrefix = getFullPath(uriResolver, schId, false);
    const localRefs = {};
    const schemaRefs = new Set();
    traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === undefined)
            return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
            innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
            // eslint-disable-next-line @typescript-eslint/unbound-method
            const _resolve = this.opts.uriResolver.resolve;
            ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
            if (schemaRefs.has(ref))
                throw ambiguos(ref);
            schemaRefs.add(ref);
            let schOrRef = this.refs[ref];
            if (typeof schOrRef == "string")
                schOrRef = this.refs[schOrRef];
            if (typeof schOrRef == "object") {
                checkAmbiguosRef(sch, schOrRef.schema, ref);
            }
            else if (ref !== normalizeId(fullPath)) {
                if (ref[0] === "#") {
                    checkAmbiguosRef(sch, localRefs[ref], ref);
                    localRefs[ref] = sch;
                }
                else {
                    this.refs[ref] = fullPath;
                }
            }
            return ref;
        }
        function addAnchor(anchor) {
            if (typeof anchor == "string") {
                if (!ANCHOR.test(anchor))
                    throw new Error(`invalid anchor "${anchor}"`);
                addRef.call(this, `#${anchor}`);
            }
        }
    });
    return localRefs;
    function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== undefined && !equal(sch1, sch2))
            throw ambiguos(ref);
    }
    function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
    }
}
exports.getSchemaRefs = getSchemaRefs;
//# sourceMappingURL=resolve.js.map

/***/ }),

/***/ 7353:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.getRules = exports.isJSONType = void 0;
const _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
const jsonTypes = new Set(_jsonTypes);
function isJSONType(x) {
    return typeof x == "string" && jsonTypes.has(x);
}
exports.isJSONType = isJSONType;
function getRules() {
    const groups = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] },
    };
    return {
        types: { ...groups, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
        post: { rules: [] },
        all: {},
        keywords: {},
    };
}
exports.getRules = getRules;
//# sourceMappingURL=rules.js.map

/***/ }),

/***/ 4464:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
const codegen_1 = __nccwpck_require__(1436);
const code_1 = __nccwpck_require__(567);
// TODO refactor to use Set
function toHash(arr) {
    const hash = {};
    for (const item of arr)
        hash[item] = true;
    return hash;
}
exports.toHash = toHash;
function alwaysValidSchema(it, schema) {
    if (typeof schema == "boolean")
        return schema;
    if (Object.keys(schema).length === 0)
        return true;
    checkUnknownRules(it, schema);
    return !schemaHasRules(schema, it.self.RULES.all);
}
exports.alwaysValidSchema = alwaysValidSchema;
function checkUnknownRules(it, schema = it.schema) {
    const { opts, self } = it;
    if (!opts.strictSchema)
        return;
    if (typeof schema === "boolean")
        return;
    const rules = self.RULES.keywords;
    for (const key in schema) {
        if (!rules[key])
            checkStrictMode(it, `unknown keyword: "${key}"`);
    }
}
exports.checkUnknownRules = checkUnknownRules;
function schemaHasRules(schema, rules) {
    if (typeof schema == "boolean")
        return !schema;
    for (const key in schema)
        if (rules[key])
            return true;
    return false;
}
exports.schemaHasRules = schemaHasRules;
function schemaHasRulesButRef(schema, RULES) {
    if (typeof schema == "boolean")
        return !schema;
    for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
            return true;
    return false;
}
exports.schemaHasRulesButRef = schemaHasRulesButRef;
function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
    if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
            return schema;
        if (typeof schema == "string")
            return (0, codegen_1._) `${schema}`;
    }
    return (0, codegen_1._) `${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
}
exports.schemaRefOrVal = schemaRefOrVal;
function unescapeFragment(str) {
    return unescapeJsonPointer(decodeURIComponent(str));
}
exports.unescapeFragment = unescapeFragment;
function escapeFragment(str) {
    return encodeURIComponent(escapeJsonPointer(str));
}
exports.escapeFragment = escapeFragment;
function escapeJsonPointer(str) {
    if (typeof str == "number")
        return `${str}`;
    return str.replace(/~/g, "~0").replace(/\//g, "~1");
}
exports.escapeJsonPointer = escapeJsonPointer;
function unescapeJsonPointer(str) {
    return str.replace(/~1/g, "/").replace(/~0/g, "~");
}
exports.unescapeJsonPointer = unescapeJsonPointer;
function eachItem(xs, f) {
    if (Array.isArray(xs)) {
        for (const x of xs)
            f(x);
    }
    else {
        f(xs);
    }
}
exports.eachItem = eachItem;
function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName, }) {
    return (gen, from, to, toName) => {
        const res = to === undefined
            ? from
            : to instanceof codegen_1.Name
                ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to)
                : from instanceof codegen_1.Name
                    ? (mergeToName(gen, to, from), from)
                    : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
    };
}
exports.mergeEvaluated = {
    props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._) `${to} !== true && ${from} !== undefined`, () => {
            gen.if((0, codegen_1._) `${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._) `${to} || {}`).code((0, codegen_1._) `Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._) `${to} !== true`, () => {
            if (from === true) {
                gen.assign(to, true);
            }
            else {
                gen.assign(to, (0, codegen_1._) `${to} || {}`);
                setEvaluated(gen, to, from);
            }
        }),
        mergeValues: (from, to) => (from === true ? true : { ...from, ...to }),
        resultToName: evaluatedPropsToName,
    }),
    items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._) `${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._) `${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._) `${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._) `${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => (from === true ? true : Math.max(from, to)),
        resultToName: (gen, items) => gen.var("items", items),
    }),
};
function evaluatedPropsToName(gen, ps) {
    if (ps === true)
        return gen.var("props", true);
    const props = gen.var("props", (0, codegen_1._) `{}`);
    if (ps !== undefined)
        setEvaluated(gen, props, ps);
    return props;
}
exports.evaluatedPropsToName = evaluatedPropsToName;
function setEvaluated(gen, props, ps) {
    Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._) `${props}${(0, codegen_1.getProperty)(p)}`, true));
}
exports.setEvaluated = setEvaluated;
const snippets = {};
function useFunc(gen, f) {
    return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code)),
    });
}
exports.useFunc = useFunc;
var Type;
(function (Type) {
    Type[Type["Num"] = 0] = "Num";
    Type[Type["Str"] = 1] = "Str";
})(Type || (exports.Type = Type = {}));
function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
    // let path
    if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax
            ? isNumber
                ? (0, codegen_1._) `"[" + ${dataProp} + "]"`
                : (0, codegen_1._) `"['" + ${dataProp} + "']"`
            : isNumber
                ? (0, codegen_1._) `"/" + ${dataProp}`
                : (0, codegen_1._) `"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`; // TODO maybe use global escapePointer
    }
    return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
}
exports.getErrorPath = getErrorPath;
function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
    if (!mode)
        return;
    msg = `strict mode: ${msg}`;
    if (mode === true)
        throw new Error(msg);
    it.self.logger.warn(msg);
}
exports.checkStrictMode = checkStrictMode;
//# sourceMappingURL=util.js.map

/***/ }),

/***/ 7692:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
function schemaHasRulesForType({ schema, self }, type) {
    const group = self.RULES.types[type];
    return group && group !== true && shouldUseGroup(schema, group);
}
exports.schemaHasRulesForType = schemaHasRulesForType;
function shouldUseGroup(schema, group) {
    return group.rules.some((rule) => shouldUseRule(schema, rule));
}
exports.shouldUseGroup = shouldUseGroup;
function shouldUseRule(schema, rule) {
    var _a;
    return (schema[rule.keyword] !== undefined ||
        ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== undefined)));
}
exports.shouldUseRule = shouldUseRule;
//# sourceMappingURL=applicability.js.map

/***/ }),

/***/ 5346:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
const errors_1 = __nccwpck_require__(1283);
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const boolError = {
    message: "boolean schema is false",
};
function topBoolOrEmptySchema(it) {
    const { gen, schema, validateName } = it;
    if (schema === false) {
        falseSchemaError(it, false);
    }
    else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
    }
    else {
        gen.assign((0, codegen_1._) `${validateName}.errors`, null);
        gen.return(true);
    }
}
exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
function boolOrEmptySchema(it, valid) {
    const { gen, schema } = it;
    if (schema === false) {
        gen.var(valid, false); // TODO var
        falseSchemaError(it);
    }
    else {
        gen.var(valid, true); // TODO var
    }
}
exports.boolOrEmptySchema = boolOrEmptySchema;
function falseSchemaError(it, overrideAllErrors) {
    const { gen, data } = it;
    // TODO maybe some other interface should be used for non-keyword validation errors...
    const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it,
    };
    (0, errors_1.reportError)(cxt, boolError, undefined, overrideAllErrors);
}
//# sourceMappingURL=boolSchema.js.map

/***/ }),

/***/ 6685:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
const rules_1 = __nccwpck_require__(7353);
const applicability_1 = __nccwpck_require__(7692);
const errors_1 = __nccwpck_require__(1283);
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
var DataType;
(function (DataType) {
    DataType[DataType["Correct"] = 0] = "Correct";
    DataType[DataType["Wrong"] = 1] = "Wrong";
})(DataType || (exports.DataType = DataType = {}));
function getSchemaTypes(schema) {
    const types = getJSONTypes(schema.type);
    const hasNull = types.includes("null");
    if (hasNull) {
        if (schema.nullable === false)
            throw new Error("type: null contradicts nullable: false");
    }
    else {
        if (!types.length && schema.nullable !== undefined) {
            throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
            types.push("null");
    }
    return types;
}
exports.getSchemaTypes = getSchemaTypes;
// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
function getJSONTypes(ts) {
    const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
    if (types.every(rules_1.isJSONType))
        return types;
    throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
}
exports.getJSONTypes = getJSONTypes;
function coerceAndCheckDataType(it, types) {
    const { gen, data, opts } = it;
    const coerceTo = coerceToTypes(types, opts.coerceTypes);
    const checkTypes = types.length > 0 &&
        !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
    if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
            if (coerceTo.length)
                coerceData(it, types, coerceTo);
            else
                reportTypeError(it);
        });
    }
    return checkTypes;
}
exports.coerceAndCheckDataType = coerceAndCheckDataType;
const COERCIBLE = new Set(["string", "number", "integer", "boolean", "null"]);
function coerceToTypes(types, coerceTypes) {
    return coerceTypes
        ? types.filter((t) => COERCIBLE.has(t) || (coerceTypes === "array" && t === "array"))
        : [];
}
function coerceData(it, types, coerceTo) {
    const { gen, data, opts } = it;
    const dataType = gen.let("dataType", (0, codegen_1._) `typeof ${data}`);
    const coerced = gen.let("coerced", (0, codegen_1._) `undefined`);
    if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._) `${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen
            .assign(data, (0, codegen_1._) `${data}[0]`)
            .assign(dataType, (0, codegen_1._) `typeof ${data}`)
            .if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
    }
    gen.if((0, codegen_1._) `${coerced} !== undefined`);
    for (const t of coerceTo) {
        if (COERCIBLE.has(t) || (t === "array" && opts.coerceTypes === "array")) {
            coerceSpecificType(t);
        }
    }
    gen.else();
    reportTypeError(it);
    gen.endIf();
    gen.if((0, codegen_1._) `${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
    });
    function coerceSpecificType(t) {
        switch (t) {
            case "string":
                gen
                    .elseIf((0, codegen_1._) `${dataType} == "number" || ${dataType} == "boolean"`)
                    .assign(coerced, (0, codegen_1._) `"" + ${data}`)
                    .elseIf((0, codegen_1._) `${data} === null`)
                    .assign(coerced, (0, codegen_1._) `""`);
                return;
            case "number":
                gen
                    .elseIf((0, codegen_1._) `${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`)
                    .assign(coerced, (0, codegen_1._) `+${data}`);
                return;
            case "integer":
                gen
                    .elseIf((0, codegen_1._) `${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`)
                    .assign(coerced, (0, codegen_1._) `+${data}`);
                return;
            case "boolean":
                gen
                    .elseIf((0, codegen_1._) `${data} === "false" || ${data} === 0 || ${data} === null`)
                    .assign(coerced, false)
                    .elseIf((0, codegen_1._) `${data} === "true" || ${data} === 1`)
                    .assign(coerced, true);
                return;
            case "null":
                gen.elseIf((0, codegen_1._) `${data} === "" || ${data} === 0 || ${data} === false`);
                gen.assign(coerced, null);
                return;
            case "array":
                gen
                    .elseIf((0, codegen_1._) `${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`)
                    .assign(coerced, (0, codegen_1._) `[${data}]`);
        }
    }
}
function assignParentData({ gen, parentData, parentDataProperty }, expr) {
    // TODO use gen.property
    gen.if((0, codegen_1._) `${parentData} !== undefined`, () => gen.assign((0, codegen_1._) `${parentData}[${parentDataProperty}]`, expr));
}
function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
    const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
    let cond;
    switch (dataType) {
        case "null":
            return (0, codegen_1._) `${data} ${EQ} null`;
        case "array":
            cond = (0, codegen_1._) `Array.isArray(${data})`;
            break;
        case "object":
            cond = (0, codegen_1._) `${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
            break;
        case "integer":
            cond = numCond((0, codegen_1._) `!(${data} % 1) && !isNaN(${data})`);
            break;
        case "number":
            cond = numCond();
            break;
        default:
            return (0, codegen_1._) `typeof ${data} ${EQ} ${dataType}`;
    }
    return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
    function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._) `typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._) `isFinite(${data})` : codegen_1.nil);
    }
}
exports.checkDataType = checkDataType;
function checkDataTypes(dataTypes, data, strictNums, correct) {
    if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
    }
    let cond;
    const types = (0, util_1.toHash)(dataTypes);
    if (types.array && types.object) {
        const notObj = (0, codegen_1._) `typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._) `!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
    }
    else {
        cond = codegen_1.nil;
    }
    if (types.number)
        delete types.integer;
    for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
    return cond;
}
exports.checkDataTypes = checkDataTypes;
const typeError = {
    message: ({ schema }) => `must be ${schema}`,
    params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._) `{type: ${schema}}` : (0, codegen_1._) `{type: ${schemaValue}}`,
};
function reportTypeError(it) {
    const cxt = getTypeErrorContext(it);
    (0, errors_1.reportError)(cxt, typeError);
}
exports.reportTypeError = reportTypeError;
function getTypeErrorContext(it) {
    const { gen, data, schema } = it;
    const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
    return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it,
    };
}
//# sourceMappingURL=dataType.js.map

/***/ }),

/***/ 1699:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.assignDefaults = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
function assignDefaults(it, ty) {
    const { properties, items } = it.schema;
    if (ty === "object" && properties) {
        for (const key in properties) {
            assignDefault(it, key, properties[key].default);
        }
    }
    else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
    }
}
exports.assignDefaults = assignDefaults;
function assignDefault(it, prop, defaultValue) {
    const { gen, compositeRule, data, opts } = it;
    if (defaultValue === undefined)
        return;
    const childData = (0, codegen_1._) `${data}${(0, codegen_1.getProperty)(prop)}`;
    if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
    }
    let condition = (0, codegen_1._) `${childData} === undefined`;
    if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._) `${condition} || ${childData} === null || ${childData} === ""`;
    }
    // `${childData} === undefined` +
    // (opts.useDefaults === "empty" ? ` || ${childData} === null || ${childData} === ""` : "")
    gen.if(condition, (0, codegen_1._) `${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
}
//# sourceMappingURL=defaults.js.map

/***/ }),

/***/ 7881:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
const boolSchema_1 = __nccwpck_require__(5346);
const dataType_1 = __nccwpck_require__(6685);
const applicability_1 = __nccwpck_require__(7692);
const dataType_2 = __nccwpck_require__(6685);
const defaults_1 = __nccwpck_require__(1699);
const keyword_1 = __nccwpck_require__(5202);
const subschema_1 = __nccwpck_require__(6200);
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const resolve_1 = __nccwpck_require__(4090);
const util_1 = __nccwpck_require__(4464);
const errors_1 = __nccwpck_require__(1283);
// schema compilation - generates validation function, subschemaCode (below) is used for subschemas
function validateFunctionCode(it) {
    if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
            topSchemaObjCode(it);
            return;
        }
    }
    validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
}
exports.validateFunctionCode = validateFunctionCode;
function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body) {
    if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._) `${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
            gen.code((0, codegen_1._) `"use strict"; ${funcSourceUrl(schema, opts)}`);
            destructureValCxtES5(gen, opts);
            gen.code(body);
        });
    }
    else {
        gen.func(validateName, (0, codegen_1._) `${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body));
    }
}
function destructureValCxt(opts) {
    return (0, codegen_1._) `{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._) `, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
}
function destructureValCxtES5(gen, opts) {
    gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._) `${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._) `${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._) `${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._) `${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
            gen.var(names_1.default.dynamicAnchors, (0, codegen_1._) `${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
    }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._) `""`);
        gen.var(names_1.default.parentData, (0, codegen_1._) `undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._) `undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
            gen.var(names_1.default.dynamicAnchors, (0, codegen_1._) `{}`);
    });
}
function topSchemaObjCode(it) {
    const { schema, opts, gen } = it;
    validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
            commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
            resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
    });
    return;
}
function resetEvaluated(it) {
    // TODO maybe some hook to execute it in the end to check whether props/items are Name, as in assignEvaluated
    const { gen, validateName } = it;
    it.evaluated = gen.const("evaluated", (0, codegen_1._) `${validateName}.evaluated`);
    gen.if((0, codegen_1._) `${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._) `${it.evaluated}.props`, (0, codegen_1._) `undefined`));
    gen.if((0, codegen_1._) `${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._) `${it.evaluated}.items`, (0, codegen_1._) `undefined`));
}
function funcSourceUrl(schema, opts) {
    const schId = typeof schema == "object" && schema[opts.schemaId];
    return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._) `/*# sourceURL=${schId} */` : codegen_1.nil;
}
// schema compilation - this function is used recursively to generate code for sub-schemas
function subschemaCode(it, valid) {
    if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
            subSchemaObjCode(it, valid);
            return;
        }
    }
    (0, boolSchema_1.boolOrEmptySchema)(it, valid);
}
function schemaCxtHasRules({ schema, self }) {
    if (typeof schema == "boolean")
        return !schema;
    for (const key in schema)
        if (self.RULES.all[key])
            return true;
    return false;
}
function isSchemaObj(it) {
    return typeof it.schema != "boolean";
}
function subSchemaObjCode(it, valid) {
    const { schema, gen, opts } = it;
    if (opts.$comment && schema.$comment)
        commentKeyword(it);
    updateContext(it);
    checkAsyncSchema(it);
    const errsCount = gen.const("_errs", names_1.default.errors);
    typeAndKeywords(it, errsCount);
    // TODO var
    gen.var(valid, (0, codegen_1._) `${errsCount} === ${names_1.default.errors}`);
}
function checkKeywords(it) {
    (0, util_1.checkUnknownRules)(it);
    checkRefsAndKeywords(it);
}
function typeAndKeywords(it, errsCount) {
    if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
    const types = (0, dataType_1.getSchemaTypes)(it.schema);
    const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
    schemaKeywords(it, types, !checkedTypes, errsCount);
}
function checkRefsAndKeywords(it) {
    const { schema, errSchemaPath, opts, self } = it;
    if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
    }
}
function checkNoDefault(it) {
    const { schema, opts } = it;
    if (schema.default !== undefined && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
    }
}
function updateContext(it) {
    const schId = it.schema[it.opts.schemaId];
    if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
}
function checkAsyncSchema(it) {
    if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
}
function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
    const msg = schema.$comment;
    if (opts.$comment === true) {
        gen.code((0, codegen_1._) `${names_1.default.self}.logger.log(${msg})`);
    }
    else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str) `${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._) `${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
    }
}
function returnResults(it) {
    const { gen, schemaEnv, validateName, ValidationError, opts } = it;
    if (schemaEnv.$async) {
        // TODO assign unevaluated
        gen.if((0, codegen_1._) `${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._) `new ${ValidationError}(${names_1.default.vErrors})`));
    }
    else {
        gen.assign((0, codegen_1._) `${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
            assignEvaluated(it);
        gen.return((0, codegen_1._) `${names_1.default.errors} === 0`);
    }
}
function assignEvaluated({ gen, evaluated, props, items }) {
    if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._) `${evaluated}.props`, props);
    if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._) `${evaluated}.items`, items);
}
function schemaKeywords(it, types, typeErrors, errsCount) {
    const { gen, schema, data, allErrors, opts, self } = it;
    const { RULES } = self;
    if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition)); // TODO typecast
        return;
    }
    if (!opts.jtd)
        checkStrictTypes(it, types);
    gen.block(() => {
        for (const group of RULES.rules)
            groupKeywords(group);
        groupKeywords(RULES.post);
    });
    function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
            return;
        if (group.type) {
            gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
            iterateKeywords(it, group);
            if (types.length === 1 && types[0] === group.type && typeErrors) {
                gen.else();
                (0, dataType_2.reportTypeError)(it);
            }
            gen.endIf();
        }
        else {
            iterateKeywords(it, group);
        }
        // TODO make it "ok" call?
        if (!allErrors)
            gen.if((0, codegen_1._) `${names_1.default.errors} === ${errsCount || 0}`);
    }
}
function iterateKeywords(it, group) {
    const { gen, schema, opts: { useDefaults }, } = it;
    if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
    gen.block(() => {
        for (const rule of group.rules) {
            if ((0, applicability_1.shouldUseRule)(schema, rule)) {
                keywordCode(it, rule.keyword, rule.definition, group.type);
            }
        }
    });
}
function checkStrictTypes(it, types) {
    if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
    checkContextTypes(it, types);
    if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
    checkKeywordTypes(it, it.dataTypes);
}
function checkContextTypes(it, types) {
    if (!types.length)
        return;
    if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
    }
    types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
            strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
    });
    narrowSchemaTypes(it, types);
}
function checkMultipleTypes(it, ts) {
    if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
    }
}
function checkKeywordTypes(it, ts) {
    const rules = it.self.RULES.all;
    for (const keyword in rules) {
        const rule = rules[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
            const { type } = rule.definition;
            if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
                strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
            }
        }
    }
}
function hasApplicableType(schTs, kwdT) {
    return schTs.includes(kwdT) || (kwdT === "number" && schTs.includes("integer"));
}
function includesType(ts, t) {
    return ts.includes(t) || (t === "integer" && ts.includes("number"));
}
function narrowSchemaTypes(it, withTypes) {
    const ts = [];
    for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
            ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
            ts.push("integer");
    }
    it.dataTypes = ts;
}
function strictTypesError(it, msg) {
    const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
    msg += ` at "${schemaPath}" (strictTypes)`;
    (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
}
class KeywordCxt {
    constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
            this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        }
        else {
            this.schemaCode = this.schemaValue;
            if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
                throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
            }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
            this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
    }
    result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
    }
    failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
            failAction();
        else
            this.error();
        if (successAction) {
            this.gen.else();
            successAction();
            if (this.allErrors)
                this.gen.endIf();
        }
        else {
            if (this.allErrors)
                this.gen.endIf();
            else
                this.gen.else();
        }
    }
    pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), undefined, failAction);
    }
    fail(condition) {
        if (condition === undefined) {
            this.error();
            if (!this.allErrors)
                this.gen.if(false); // this branch will be removed by gen.optimize
            return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
            this.gen.endIf();
        else
            this.gen.else();
    }
    fail$data(condition) {
        if (!this.$data)
            return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._) `${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
    }
    error(append, errorParams, errorPaths) {
        if (errorParams) {
            this.setParams(errorParams);
            this._error(append, errorPaths);
            this.setParams({});
            return;
        }
        this._error(append, errorPaths);
    }
    _error(append, errorPaths) {
        ;
        (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
    }
    $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
    }
    reset() {
        if (this.errsCount === undefined)
            throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
    }
    ok(cond) {
        if (!this.allErrors)
            this.gen.if(cond);
    }
    setParams(obj, assign) {
        if (assign)
            Object.assign(this.params, obj);
        else
            this.params = obj;
    }
    block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
            this.check$data(valid, $dataValid);
            codeBlock();
        });
    }
    check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
            return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._) `${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
            gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
            gen.elseIf(this.invalid$data());
            this.$dataError();
            if (valid !== codegen_1.nil)
                gen.assign(valid, false);
        }
        gen.else();
    }
    invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
            if (schemaType.length) {
                /* istanbul ignore if */
                if (!(schemaCode instanceof codegen_1.Name))
                    throw new Error("ajv implementation error");
                const st = Array.isArray(schemaType) ? schemaType : [schemaType];
                return (0, codegen_1._) `${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
            }
            return codegen_1.nil;
        }
        function invalid$DataSchema() {
            if (def.validateSchema) {
                const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema }); // TODO value.code for standalone
                return (0, codegen_1._) `!${validateSchemaRef}(${schemaCode})`;
            }
            return codegen_1.nil;
        }
    }
    subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: undefined, props: undefined };
        subschemaCode(nextContext, valid);
        return nextContext;
    }
    mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
            return;
        if (it.props !== true && schemaCxt.props !== undefined) {
            it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== undefined) {
            it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
    }
    mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
            gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
            return true;
        }
    }
}
exports.KeywordCxt = KeywordCxt;
function keywordCode(it, keyword, def, ruleType) {
    const cxt = new KeywordCxt(it, def, keyword);
    if ("code" in def) {
        def.code(cxt, ruleType);
    }
    else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
    }
    else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
    }
    else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
    }
}
const JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
const RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
function getData($data, { dataLevel, dataNames, dataPathArr }) {
    let jsonPointer;
    let data;
    if ($data === "")
        return names_1.default.rootData;
    if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
            throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
    }
    else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
            throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
            if (up >= dataLevel)
                throw new Error(errorMsg("property/index", up));
            return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
            throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
            return data;
    }
    let expr = data;
    const segments = jsonPointer.split("/");
    for (const segment of segments) {
        if (segment) {
            data = (0, codegen_1._) `${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
            expr = (0, codegen_1._) `${expr} && ${data}`;
        }
    }
    return expr;
    function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
    }
}
exports.getData = getData;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 5202:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const code_1 = __nccwpck_require__(8484);
const errors_1 = __nccwpck_require__(1283);
function macroKeywordCode(cxt, def) {
    const { gen, keyword, schema, parentSchema, it } = cxt;
    const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
    const schemaRef = useKeyword(gen, keyword, macroSchema);
    if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
    const valid = gen.name("valid");
    cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true,
    }, valid);
    cxt.pass(valid, () => cxt.error(true));
}
exports.macroKeywordCode = macroKeywordCode;
function funcKeywordCode(cxt, def) {
    var _a;
    const { gen, keyword, schema, parentSchema, $data, it } = cxt;
    checkAsyncKeyword(it, def);
    const validate = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
    const validateRef = useKeyword(gen, keyword, validate);
    const valid = gen.let("valid");
    cxt.block$data(valid, validateKeyword);
    cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
    function validateKeyword() {
        if (def.errors === false) {
            assignValid();
            if (def.modifying)
                modifyData(cxt);
            reportErrs(() => cxt.error());
        }
        else {
            const ruleErrs = def.async ? validateAsync() : validateSync();
            if (def.modifying)
                modifyData(cxt);
            reportErrs(() => addErrs(cxt, ruleErrs));
        }
    }
    function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._) `await `), (e) => gen.assign(valid, false).if((0, codegen_1._) `${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._) `${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
    }
    function validateSync() {
        const validateErrs = (0, codegen_1._) `${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
    }
    function assignValid(_await = def.async ? (0, codegen_1._) `await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !(("compile" in def && !$data) || def.schema === false);
        gen.assign(valid, (0, codegen_1._) `${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
    }
    function reportErrs(errors) {
        var _a;
        gen.if((0, codegen_1.not)((_a = def.valid) !== null && _a !== void 0 ? _a : valid), errors);
    }
}
exports.funcKeywordCode = funcKeywordCode;
function modifyData(cxt) {
    const { gen, data, it } = cxt;
    gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._) `${it.parentData}[${it.parentDataProperty}]`));
}
function addErrs(cxt, errs) {
    const { gen } = cxt;
    gen.if((0, codegen_1._) `Array.isArray(${errs})`, () => {
        gen
            .assign(names_1.default.vErrors, (0, codegen_1._) `${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`)
            .assign(names_1.default.errors, (0, codegen_1._) `${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
    }, () => cxt.error());
}
function checkAsyncKeyword({ schemaEnv }, def) {
    if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
}
function useKeyword(gen, keyword, result) {
    if (result === undefined)
        throw new Error(`keyword "${keyword}" failed to compile`);
    return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
}
function validSchemaType(schema, schemaType, allowUndefined = false) {
    // TODO add tests
    return (!schemaType.length ||
        schemaType.some((st) => st === "array"
            ? Array.isArray(schema)
            : st === "object"
                ? schema && typeof schema == "object" && !Array.isArray(schema)
                : typeof schema == st || (allowUndefined && typeof schema == "undefined")));
}
exports.validSchemaType = validSchemaType;
function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
    /* istanbul ignore if */
    if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
    }
    const deps = def.dependencies;
    if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
    }
    if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
            const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` +
                self.errorsText(def.validateSchema.errors);
            if (opts.validateSchema === "log")
                self.logger.error(msg);
            else
                throw new Error(msg);
        }
    }
}
exports.validateKeywordUsage = validateKeywordUsage;
//# sourceMappingURL=keyword.js.map

/***/ }),

/***/ 6200:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
    if (keyword !== undefined && schema !== undefined) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
    }
    if (keyword !== undefined) {
        const sch = it.schema[keyword];
        return schemaProp === undefined
            ? {
                schema: sch,
                schemaPath: (0, codegen_1._) `${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
                errSchemaPath: `${it.errSchemaPath}/${keyword}`,
            }
            : {
                schema: sch[schemaProp],
                schemaPath: (0, codegen_1._) `${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
                errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`,
            };
    }
    if (schema !== undefined) {
        if (schemaPath === undefined || errSchemaPath === undefined || topSchemaRef === undefined) {
            throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
            schema,
            schemaPath,
            topSchemaRef,
            errSchemaPath,
        };
    }
    throw new Error('either "keyword" or "schema" must be passed');
}
exports.getSubschema = getSubschema;
function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
    if (data !== undefined && dataProp !== undefined) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
    }
    const { gen } = it;
    if (dataProp !== undefined) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._) `${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str) `${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._) `${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
    }
    if (data !== undefined) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true); // replaceable if used once?
        dataContextProps(nextData);
        if (propertyName !== undefined)
            subschema.propertyName = propertyName;
        // TODO something is possibly wrong here with not changing parentDataProperty and not appending dataPathArr
    }
    if (dataTypes)
        subschema.dataTypes = dataTypes;
    function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
    }
}
exports.extendSubschemaData = extendSubschemaData;
function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
    if (compositeRule !== undefined)
        subschema.compositeRule = compositeRule;
    if (createErrors !== undefined)
        subschema.createErrors = createErrors;
    if (allErrors !== undefined)
        subschema.allErrors = allErrors;
    subschema.jtdDiscriminator = jtdDiscriminator; // not inherited
    subschema.jtdMetadata = jtdMetadata; // not inherited
}
exports.extendSubschemaMode = extendSubschemaMode;
//# sourceMappingURL=subschema.js.map

/***/ }),

/***/ 3893:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
var validate_1 = __nccwpck_require__(7881);
Object.defineProperty(exports, "KeywordCxt", ({ enumerable: true, get: function () { return validate_1.KeywordCxt; } }));
var codegen_1 = __nccwpck_require__(1436);
Object.defineProperty(exports, "_", ({ enumerable: true, get: function () { return codegen_1._; } }));
Object.defineProperty(exports, "str", ({ enumerable: true, get: function () { return codegen_1.str; } }));
Object.defineProperty(exports, "stringify", ({ enumerable: true, get: function () { return codegen_1.stringify; } }));
Object.defineProperty(exports, "nil", ({ enumerable: true, get: function () { return codegen_1.nil; } }));
Object.defineProperty(exports, "Name", ({ enumerable: true, get: function () { return codegen_1.Name; } }));
Object.defineProperty(exports, "CodeGen", ({ enumerable: true, get: function () { return codegen_1.CodeGen; } }));
const validation_error_1 = __nccwpck_require__(3021);
const ref_error_1 = __nccwpck_require__(3162);
const rules_1 = __nccwpck_require__(7353);
const compile_1 = __nccwpck_require__(2718);
const codegen_2 = __nccwpck_require__(1436);
const resolve_1 = __nccwpck_require__(4090);
const dataType_1 = __nccwpck_require__(6685);
const util_1 = __nccwpck_require__(4464);
const $dataRefSchema = __nccwpck_require__(3837);
const uri_1 = __nccwpck_require__(6285);
const defaultRegExp = (str, flags) => new RegExp(str, flags);
defaultRegExp.code = "new RegExp";
const META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
const EXT_SCOPE_NAMES = new Set([
    "validate",
    "serialize",
    "parse",
    "wrapper",
    "root",
    "schema",
    "keyword",
    "pattern",
    "formats",
    "validate$data",
    "func",
    "obj",
    "Error",
]);
const removedOptions = {
    errorDataPath: "",
    format: "`validateFormats: false` can be used instead.",
    nullable: '"nullable" keyword is supported by default.',
    jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
    extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
    missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
    processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
    sourceCode: "Use option `code: {source: true}`",
    strictDefaults: "It is default now, see option `strict`.",
    strictKeywords: "It is default now, see option `strict`.",
    uniqueItems: '"uniqueItems" keyword is always validated.',
    unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
    cache: "Map is used as cache, schema object as key.",
    serialize: "Map is used as cache, schema object as key.",
    ajvErrors: "It is default now.",
};
const deprecatedOptions = {
    ignoreKeywordsWithRef: "",
    jsPropertySyntax: "",
    unicode: '"minLength"/"maxLength" account for unicode characters by default.',
};
const MAX_EXPRESSION = 200;
// eslint-disable-next-line complexity
function requiredOptions(o) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
    const s = o.strict;
    const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
    const optimize = _optz === true || _optz === undefined ? 1 : _optz || 0;
    const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
    const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
    return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver: uriResolver,
    };
}
class Ajv {
    constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = Object.create(null);
        this._compilations = new Set();
        this._loading = {};
        this._cache = new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
            addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
            addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
            this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
    }
    _addVocabularies() {
        this.addKeyword("$async");
    }
    _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
            _dataRefSchema = { ...$dataRefSchema };
            _dataRefSchema.id = _dataRefSchema.$id;
            delete _dataRefSchema.$id;
        }
        if (meta && $data)
            this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
    }
    defaultMeta() {
        const { meta, schemaId } = this.opts;
        return (this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : undefined);
    }
    validate(schemaKeyRef, // key, ref or schema object
    // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
    data // to be validated
    ) {
        let v;
        if (typeof schemaKeyRef == "string") {
            v = this.getSchema(schemaKeyRef);
            if (!v)
                throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        }
        else {
            v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
            this.errors = v.errors;
        return valid;
    }
    compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return (sch.validate || this._compileSchemaEnv(sch));
    }
    compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
            throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
            await loadMetaSchema.call(this, _schema.$schema);
            const sch = this._addSchema(_schema, _meta);
            return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
            if ($ref && !this.getSchema($ref)) {
                await runCompileAsync.call(this, { $ref }, true);
            }
        }
        async function _compileAsync(sch) {
            try {
                return this._compileSchemaEnv(sch);
            }
            catch (e) {
                if (!(e instanceof ref_error_1.default))
                    throw e;
                checkLoaded.call(this, e);
                await loadMissingSchema.call(this, e.missingSchema);
                return _compileAsync.call(this, sch);
            }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
            if (this.refs[ref]) {
                throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
            }
        }
        async function loadMissingSchema(ref) {
            const _schema = await _loadSchema.call(this, ref);
            if (!this.refs[ref])
                await loadMetaSchema.call(this, _schema.$schema);
            if (!this.refs[ref])
                this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
            const p = this._loading[ref];
            if (p)
                return p;
            try {
                return await (this._loading[ref] = loadSchema(ref));
            }
            finally {
                delete this._loading[ref];
            }
        }
    }
    // Adds schema to the instance
    addSchema(schema, // If array is passed, `key` will be ignored
    key, // Optional schema key. Can be passed to `validate` method instead of schema object or id/ref. One schema per instance can have empty `id` and `key`.
    _meta, // true if schema is a meta-schema. Used internally, addMetaSchema should be used instead.
    _validateSchema = this.opts.validateSchema // false to skip schema validation. Used internally, option validateSchema should be used instead.
    ) {
        if (Array.isArray(schema)) {
            for (const sch of schema)
                this.addSchema(sch, undefined, _meta, _validateSchema);
            return this;
        }
        let id;
        if (typeof schema === "object") {
            const { schemaId } = this.opts;
            id = schema[schemaId];
            if (id !== undefined && typeof id != "string") {
                throw new Error(`schema ${schemaId} must be string`);
            }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
    }
    // Add schema that will be used to validate other schemas
    // options in META_IGNORE_OPTIONS are alway set to false
    addMetaSchema(schema, key, // schema key
    _validateSchema = this.opts.validateSchema // false to skip schema validation, can be used to override validateSchema option for meta-schema
    ) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
    }
    //  Validate schema against its meta-schema
    validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
            return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== undefined && typeof $schema != "string") {
            throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
            this.logger.warn("meta-schema not available");
            this.errors = null;
            return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
            const message = "schema is invalid: " + this.errorsText();
            if (this.opts.validateSchema === "log")
                this.logger.error(message);
            else
                throw new Error(message);
        }
        return valid;
    }
    // Get compiled schema by `key` or `ref`.
    // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
    getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
            keyRef = sch;
        if (sch === undefined) {
            const { schemaId } = this.opts;
            const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
            sch = compile_1.resolveSchema.call(this, root, keyRef);
            if (!sch)
                return;
            this.refs[keyRef] = sch;
        }
        return (sch.validate || this._compileSchemaEnv(sch));
    }
    // Remove cached schema(s).
    // If no parameter is passed all schemas but meta-schemas are removed.
    // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
    // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
    removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
            this._removeAllSchemas(this.schemas, schemaKeyRef);
            this._removeAllSchemas(this.refs, schemaKeyRef);
            return this;
        }
        switch (typeof schemaKeyRef) {
            case "undefined":
                this._removeAllSchemas(this.schemas);
                this._removeAllSchemas(this.refs);
                this._cache.clear();
                return this;
            case "string": {
                const sch = getSchEnv.call(this, schemaKeyRef);
                if (typeof sch == "object")
                    this._cache.delete(sch.schema);
                delete this.schemas[schemaKeyRef];
                delete this.refs[schemaKeyRef];
                return this;
            }
            case "object": {
                const cacheKey = schemaKeyRef;
                this._cache.delete(cacheKey);
                let id = schemaKeyRef[this.opts.schemaId];
                if (id) {
                    id = (0, resolve_1.normalizeId)(id);
                    delete this.schemas[id];
                    delete this.refs[id];
                }
                return this;
            }
            default:
                throw new Error("ajv.removeSchema: invalid parameter");
        }
    }
    // add "vocabulary" - a collection of keywords
    addVocabulary(definitions) {
        for (const def of definitions)
            this.addKeyword(def);
        return this;
    }
    addKeyword(kwdOrDef, def // deprecated
    ) {
        let keyword;
        if (typeof kwdOrDef == "string") {
            keyword = kwdOrDef;
            if (typeof def == "object") {
                this.logger.warn("these parameters are deprecated, see docs for addKeyword");
                def.keyword = keyword;
            }
        }
        else if (typeof kwdOrDef == "object" && def === undefined) {
            def = kwdOrDef;
            keyword = def.keyword;
            if (Array.isArray(keyword) && !keyword.length) {
                throw new Error("addKeywords: keyword must be string or non-empty array");
            }
        }
        else {
            throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
            (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
            return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
            ...def,
            type: (0, dataType_1.getJSONTypes)(def.type),
            schemaType: (0, dataType_1.getJSONTypes)(def.schemaType),
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0
            ? (k) => addRule.call(this, k, definition)
            : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
    }
    getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
    }
    // Remove keyword
    removeKeyword(keyword) {
        // TODO return type should be Ajv
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
            const i = group.rules.findIndex((rule) => rule.keyword === keyword);
            if (i >= 0)
                group.rules.splice(i, 1);
        }
        return this;
    }
    // Add format
    addFormat(name, format) {
        if (typeof format == "string")
            format = new RegExp(format);
        this.formats[name] = format;
        return this;
    }
    errorsText(errors = this.errors, // optional array of validation errors
    { separator = ", ", dataVar = "data" } = {} // optional options with properties `separator` and `dataVar`
    ) {
        if (!errors || errors.length === 0)
            return "No errors";
        return errors
            .map((e) => `${dataVar}${e.instancePath} ${e.message}`)
            .reduce((text, msg) => text + separator + msg);
    }
    $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
            const segments = jsonPointer.split("/").slice(1); // first segment is an empty string
            let keywords = metaSchema;
            for (const seg of segments)
                keywords = keywords[seg];
            for (const key in rules) {
                const rule = rules[key];
                if (typeof rule != "object")
                    continue;
                const { $data } = rule.definition;
                const schema = keywords[key];
                if ($data && schema)
                    keywords[key] = schemaOrData(schema);
            }
        }
        return metaSchema;
    }
    _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
            const sch = schemas[keyRef];
            if (!regex || regex.test(keyRef)) {
                if (typeof sch == "string") {
                    delete schemas[keyRef];
                }
                else if (sch && !sch.meta) {
                    this._cache.delete(sch.schema);
                    delete schemas[keyRef];
                }
            }
        }
    }
    _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
            id = schema[schemaId];
        }
        else {
            if (this.opts.jtd)
                throw new Error("schema must be object");
            else if (typeof schema != "boolean")
                throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== undefined)
            return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
            // TODO atm it is allowed to overwrite schemas without id (instead of not adding them)
            if (baseId)
                this._checkUnique(baseId);
            this.refs[baseId] = sch;
        }
        if (validateSchema)
            this.validateSchema(schema, true);
        return sch;
    }
    _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
            throw new Error(`schema with key or id "${id}" already exists`);
        }
    }
    _compileSchemaEnv(sch) {
        if (sch.meta)
            this._compileMetaSchema(sch);
        else
            compile_1.compileSchema.call(this, sch);
        /* istanbul ignore if */
        if (!sch.validate)
            throw new Error("ajv implementation error");
        return sch.validate;
    }
    _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
            compile_1.compileSchema.call(this, sch);
        }
        finally {
            this.opts = currentOpts;
        }
    }
}
Ajv.ValidationError = validation_error_1.default;
Ajv.MissingRefError = ref_error_1.default;
exports["default"] = Ajv;
function checkOptions(checkOpts, options, msg, log = "error") {
    for (const key in checkOpts) {
        const opt = key;
        if (opt in options)
            this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
    }
}
function getSchEnv(keyRef) {
    keyRef = (0, resolve_1.normalizeId)(keyRef); // TODO tests fail without this line
    return this.schemas[keyRef] || this.refs[keyRef];
}
function addInitialSchemas() {
    const optsSchemas = this.opts.schemas;
    if (!optsSchemas)
        return;
    if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
    else
        for (const key in optsSchemas)
            this.addSchema(optsSchemas[key], key);
}
function addInitialFormats() {
    for (const name in this.opts.formats) {
        const format = this.opts.formats[name];
        if (format)
            this.addFormat(name, format);
    }
}
function addInitialKeywords(defs) {
    if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
    }
    this.logger.warn("keywords option as map is deprecated, pass array");
    for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
            def.keyword = keyword;
        this.addKeyword(def);
    }
}
function getMetaSchemaOptions() {
    const metaOpts = { ...this.opts };
    for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
    return metaOpts;
}
const noLogs = { log() { }, warn() { }, error() { } };
function getLogger(logger) {
    if (logger === false)
        return noLogs;
    if (logger === undefined)
        return console;
    if (logger.log && logger.warn && logger.error)
        return logger;
    throw new Error("logger must implement log, warn and error methods");
}
const KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
function checkKeyword(keyword, def) {
    const { RULES } = this;
    (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
            throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
            throw new Error(`Keyword ${kwd} has invalid name`);
    });
    if (!def)
        return;
    if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
    }
}
function addRule(keyword, definition, dataType) {
    var _a;
    const post = definition === null || definition === void 0 ? void 0 : definition.post;
    if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
    const { RULES } = this;
    let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
    if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
    }
    RULES.keywords[keyword] = true;
    if (!definition)
        return;
    const rule = {
        keyword,
        definition: {
            ...definition,
            type: (0, dataType_1.getJSONTypes)(definition.type),
            schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType),
        },
    };
    if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
    else
        ruleGroup.rules.push(rule);
    RULES.all[keyword] = rule;
    (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
}
function addBeforeRule(ruleGroup, rule, before) {
    const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
    if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
    }
    else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
    }
}
function keywordMetaschema(def) {
    let { metaSchema } = def;
    if (metaSchema === undefined)
        return;
    if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
    def.validateSchema = this.compile(metaSchema, true);
}
const $dataRef = {
    $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
};
function schemaOrData(schema) {
    return { anyOf: [schema, $dataRef] };
}
//# sourceMappingURL=core.js.map

/***/ }),

/***/ 3995:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const metaSchema = __nccwpck_require__(1678);
const applicator = __nccwpck_require__(7216);
const unevaluated = __nccwpck_require__(9547);
const content = __nccwpck_require__(8226);
const core = __nccwpck_require__(518);
const format = __nccwpck_require__(4588);
const metadata = __nccwpck_require__(5707);
const validation = __nccwpck_require__(7082);
const META_SUPPORT_DATA = ["/properties"];
function addMetaSchema2020($data) {
    ;
    [
        metaSchema,
        applicator,
        unevaluated,
        content,
        core,
        with$data(this, format),
        metadata,
        with$data(this, validation),
    ].forEach((sch) => this.addMetaSchema(sch, undefined, false));
    return this;
    function with$data(ajv, sch) {
        return $data ? ajv.$dataMetaSchema(sch, META_SUPPORT_DATA) : sch;
    }
}
exports["default"] = addMetaSchema2020;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 4951:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
// https://github.com/ajv-validator/ajv/issues/889
const equal = __nccwpck_require__(3430);
equal.code = 'require("ajv/dist/runtime/equal").default';
exports["default"] = equal;
//# sourceMappingURL=equal.js.map

/***/ }),

/***/ 6214:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
// https://mathiasbynens.be/notes/javascript-encoding
// https://github.com/bestiejs/punycode.js - punycode.ucs2.decode
function ucs2length(str) {
    const len = str.length;
    let length = 0;
    let pos = 0;
    let value;
    while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 0xd800 && value <= 0xdbff && pos < len) {
            // high surrogate, and there is a next character
            value = str.charCodeAt(pos);
            if ((value & 0xfc00) === 0xdc00)
                pos++; // low surrogate
        }
    }
    return length;
}
exports["default"] = ucs2length;
ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
//# sourceMappingURL=ucs2length.js.map

/***/ }),

/***/ 6285:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const uri = __nccwpck_require__(4352);
uri.code = 'require("ajv/dist/runtime/uri").default';
exports["default"] = uri;
//# sourceMappingURL=uri.js.map

/***/ }),

/***/ 3021:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
class ValidationError extends Error {
    constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
    }
}
exports["default"] = ValidationError;
//# sourceMappingURL=validation_error.js.map

/***/ }),

/***/ 3448:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.validateAdditionalItems = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params: { len } }) => (0, codegen_1.str) `must NOT have more than ${len} items`,
    params: ({ params: { len } }) => (0, codegen_1._) `{limit: ${len}}`,
};
const def = {
    keyword: "additionalItems",
    type: "array",
    schemaType: ["boolean", "object"],
    before: "uniqueItems",
    error,
    code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
            (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
            return;
        }
        validateAdditionalItems(cxt, items);
    },
};
function validateAdditionalItems(cxt, items) {
    const { gen, schema, data, keyword, it } = cxt;
    it.items = true;
    const len = gen.const("len", (0, codegen_1._) `${data}.length`);
    if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._) `${len} <= ${items.length}`);
    }
    else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._) `${len} <= ${items.length}`); // TODO var
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
    }
    function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
            cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
            if (!it.allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
    }
}
exports.validateAdditionalItems = validateAdditionalItems;
exports["default"] = def;
//# sourceMappingURL=additionalItems.js.map

/***/ }),

/***/ 2431:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const code_1 = __nccwpck_require__(8484);
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: "must NOT have additional properties",
    params: ({ params }) => (0, codegen_1._) `{additionalProperty: ${params.additionalProperty}}`,
};
const def = {
    keyword: "additionalProperties",
    type: ["object"],
    schemaType: ["boolean", "object"],
    allowUndefined: true,
    trackErrors: true,
    error,
    code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        /* istanbul ignore if */
        if (!errsCount)
            throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
            return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._) `${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
            gen.forIn("key", data, (key) => {
                if (!props.length && !patProps.length)
                    additionalPropertyCode(key);
                else
                    gen.if(isAdditional(key), () => additionalPropertyCode(key));
            });
        }
        function isAdditional(key) {
            let definedProp;
            if (props.length > 8) {
                // TODO maybe an option instead of hard-coded 8?
                const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
                definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
            }
            else if (props.length) {
                definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._) `${key} === ${p}`));
            }
            else {
                definedProp = codegen_1.nil;
            }
            if (patProps.length) {
                definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._) `${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
            }
            return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
            gen.code((0, codegen_1._) `delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
            if (opts.removeAdditional === "all" || (opts.removeAdditional && schema === false)) {
                deleteAdditional(key);
                return;
            }
            if (schema === false) {
                cxt.setParams({ additionalProperty: key });
                cxt.error();
                if (!allErrors)
                    gen.break();
                return;
            }
            if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
                const valid = gen.name("valid");
                if (opts.removeAdditional === "failing") {
                    applyAdditionalSchema(key, valid, false);
                    gen.if((0, codegen_1.not)(valid), () => {
                        cxt.reset();
                        deleteAdditional(key);
                    });
                }
                else {
                    applyAdditionalSchema(key, valid);
                    if (!allErrors)
                        gen.if((0, codegen_1.not)(valid), () => gen.break());
                }
            }
        }
        function applyAdditionalSchema(key, valid, errors) {
            const subschema = {
                keyword: "additionalProperties",
                dataProp: key,
                dataPropType: util_1.Type.Str,
            };
            if (errors === false) {
                Object.assign(subschema, {
                    compositeRule: true,
                    createErrors: false,
                    allErrors: false,
                });
            }
            cxt.subschema(subschema, valid);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=additionalProperties.js.map

/***/ }),

/***/ 9205:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: "allOf",
    schemaType: "array",
    code(cxt) {
        const { gen, schema, it } = cxt;
        /* istanbul ignore if */
        if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
            if ((0, util_1.alwaysValidSchema)(it, sch))
                return;
            const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
            cxt.ok(valid);
            cxt.mergeEvaluated(schCxt);
        });
    },
};
exports["default"] = def;
//# sourceMappingURL=allOf.js.map

/***/ }),

/***/ 9380:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const code_1 = __nccwpck_require__(8484);
const def = {
    keyword: "anyOf",
    schemaType: "array",
    trackErrors: true,
    code: code_1.validateUnion,
    error: { message: "must match a schema in anyOf" },
};
exports["default"] = def;
//# sourceMappingURL=anyOf.js.map

/***/ }),

/***/ 6182:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params: { min, max } }) => max === undefined
        ? (0, codegen_1.str) `must contain at least ${min} valid item(s)`
        : (0, codegen_1.str) `must contain at least ${min} and no more than ${max} valid item(s)`,
    params: ({ params: { min, max } }) => max === undefined ? (0, codegen_1._) `{minContains: ${min}}` : (0, codegen_1._) `{minContains: ${min}, maxContains: ${max}}`,
};
const def = {
    keyword: "contains",
    type: "array",
    schemaType: ["object", "boolean"],
    before: "uniqueItems",
    trackErrors: true,
    error,
    code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
            min = minContains === undefined ? 1 : minContains;
            max = maxContains;
        }
        else {
            min = 1;
        }
        const len = gen.const("len", (0, codegen_1._) `${data}.length`);
        cxt.setParams({ min, max });
        if (max === undefined && min === 0) {
            (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
            return;
        }
        if (max !== undefined && min > max) {
            (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
            cxt.fail();
            return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
            let cond = (0, codegen_1._) `${len} >= ${min}`;
            if (max !== undefined)
                cond = (0, codegen_1._) `${cond} && ${len} <= ${max}`;
            cxt.pass(cond);
            return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === undefined && min === 1) {
            validateItems(valid, () => gen.if(valid, () => gen.break()));
        }
        else if (min === 0) {
            gen.let(valid, true);
            if (max !== undefined)
                gen.if((0, codegen_1._) `${data}.length > 0`, validateItemsWithCount);
        }
        else {
            gen.let(valid, false);
            validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
            const schValid = gen.name("_valid");
            const count = gen.let("count", 0);
            validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
            gen.forRange("i", 0, len, (i) => {
                cxt.subschema({
                    keyword: "contains",
                    dataProp: i,
                    dataPropType: util_1.Type.Num,
                    compositeRule: true,
                }, _valid);
                block();
            });
        }
        function checkLimits(count) {
            gen.code((0, codegen_1._) `${count}++`);
            if (max === undefined) {
                gen.if((0, codegen_1._) `${count} >= ${min}`, () => gen.assign(valid, true).break());
            }
            else {
                gen.if((0, codegen_1._) `${count} > ${max}`, () => gen.assign(valid, false).break());
                if (min === 1)
                    gen.assign(valid, true);
                else
                    gen.if((0, codegen_1._) `${count} >= ${min}`, () => gen.assign(valid, true));
            }
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=contains.js.map

/***/ }),

/***/ 5826:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const code_1 = __nccwpck_require__(8484);
exports.error = {
    message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str) `must have ${property_ies} ${deps} when property ${property} is present`;
    },
    params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._) `{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`, // TODO change to reference
};
const def = {
    keyword: "dependencies",
    type: "object",
    schemaType: "object",
    error: exports.error,
    code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
    },
};
function splitDependencies({ schema }) {
    const propertyDeps = {};
    const schemaDeps = {};
    for (const key in schema) {
        if (key === "__proto__")
            continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
    }
    return [propertyDeps, schemaDeps];
}
function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
    const { gen, data, it } = cxt;
    if (Object.keys(propertyDeps).length === 0)
        return;
    const missing = gen.let("missing");
    for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
            continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
            property: prop,
            depsCount: deps.length,
            deps: deps.join(", "),
        });
        if (it.allErrors) {
            gen.if(hasProperty, () => {
                for (const depProp of deps) {
                    (0, code_1.checkReportMissingProp)(cxt, depProp);
                }
            });
        }
        else {
            gen.if((0, codegen_1._) `${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
        }
    }
}
exports.validatePropertyDeps = validatePropertyDeps;
function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
    const { gen, data, keyword, it } = cxt;
    const valid = gen.name("valid");
    for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
            continue;
        gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties), () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
        }, () => gen.var(valid, true) // TODO var
        );
        cxt.ok(valid);
    }
}
exports.validateSchemaDeps = validateSchemaDeps;
exports["default"] = def;
//# sourceMappingURL=dependencies.js.map

/***/ }),

/***/ 3818:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dependencies_1 = __nccwpck_require__(5826);
const def = {
    keyword: "dependentSchemas",
    type: "object",
    schemaType: "object",
    code: (cxt) => (0, dependencies_1.validateSchemaDeps)(cxt),
};
exports["default"] = def;
//# sourceMappingURL=dependentSchemas.js.map

/***/ }),

/***/ 8584:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params }) => (0, codegen_1.str) `must match "${params.ifClause}" schema`,
    params: ({ params }) => (0, codegen_1._) `{failingKeyword: ${params.ifClause}}`,
};
const def = {
    keyword: "if",
    schemaType: ["object", "boolean"],
    trackErrors: true,
    error,
    code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === undefined && parentSchema.else === undefined) {
            (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
            return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
            const ifClause = gen.let("ifClause");
            cxt.setParams({ ifClause });
            gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        }
        else if (hasThen) {
            gen.if(schValid, validateClause("then"));
        }
        else {
            gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
            const schCxt = cxt.subschema({
                keyword: "if",
                compositeRule: true,
                createErrors: false,
                allErrors: false,
            }, schValid);
            cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
            return () => {
                const schCxt = cxt.subschema({ keyword }, schValid);
                gen.assign(valid, schValid);
                cxt.mergeValidEvaluated(schCxt, valid);
                if (ifClause)
                    gen.assign(ifClause, (0, codegen_1._) `${keyword}`);
                else
                    cxt.setParams({ ifClause: keyword });
            };
        }
    },
};
function hasSchema(it, keyword) {
    const schema = it.schema[keyword];
    return schema !== undefined && !(0, util_1.alwaysValidSchema)(it, schema);
}
exports["default"] = def;
//# sourceMappingURL=if.js.map

/***/ }),

/***/ 8775:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const additionalItems_1 = __nccwpck_require__(3448);
const prefixItems_1 = __nccwpck_require__(6467);
const items_1 = __nccwpck_require__(5791);
const items2020_1 = __nccwpck_require__(2959);
const contains_1 = __nccwpck_require__(6182);
const dependencies_1 = __nccwpck_require__(5826);
const propertyNames_1 = __nccwpck_require__(1372);
const additionalProperties_1 = __nccwpck_require__(2431);
const properties_1 = __nccwpck_require__(8778);
const patternProperties_1 = __nccwpck_require__(664);
const not_1 = __nccwpck_require__(8350);
const anyOf_1 = __nccwpck_require__(9380);
const oneOf_1 = __nccwpck_require__(2490);
const allOf_1 = __nccwpck_require__(9205);
const if_1 = __nccwpck_require__(8584);
const thenElse_1 = __nccwpck_require__(6829);
function getApplicator(draft2020 = false) {
    const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default,
    ];
    // array
    if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
    else
        applicator.push(additionalItems_1.default, items_1.default);
    applicator.push(contains_1.default);
    return applicator;
}
exports["default"] = getApplicator;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 5791:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.validateTuple = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const code_1 = __nccwpck_require__(8484);
const def = {
    keyword: "items",
    type: "array",
    schemaType: ["object", "array", "boolean"],
    before: "uniqueItems",
    code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
            return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
            return;
        cxt.ok((0, code_1.validateArray)(cxt));
    },
};
function validateTuple(cxt, extraItems, schArr = cxt.schema) {
    const { gen, parentSchema, data, keyword, it } = cxt;
    checkStrictTuple(parentSchema);
    if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
    }
    const valid = gen.name("valid");
    const len = gen.const("len", (0, codegen_1._) `${data}.length`);
    schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
        gen.if((0, codegen_1._) `${len} > ${i}`, () => cxt.subschema({
            keyword,
            schemaProp: i,
            dataProp: i,
        }, valid));
        cxt.ok(valid);
    });
    function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
            const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
            (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
    }
}
exports.validateTuple = validateTuple;
exports["default"] = def;
//# sourceMappingURL=items.js.map

/***/ }),

/***/ 2959:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const code_1 = __nccwpck_require__(8484);
const additionalItems_1 = __nccwpck_require__(3448);
const error = {
    message: ({ params: { len } }) => (0, codegen_1.str) `must NOT have more than ${len} items`,
    params: ({ params: { len } }) => (0, codegen_1._) `{limit: ${len}}`,
};
const def = {
    keyword: "items",
    type: "array",
    schemaType: ["object", "boolean"],
    before: "uniqueItems",
    error,
    code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
            return;
        if (prefixItems)
            (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
            cxt.ok((0, code_1.validateArray)(cxt));
    },
};
exports["default"] = def;
//# sourceMappingURL=items2020.js.map

/***/ }),

/***/ 8350:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: "not",
    schemaType: ["object", "boolean"],
    trackErrors: true,
    code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
            cxt.fail();
            return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
            keyword: "not",
            compositeRule: true,
            createErrors: false,
            allErrors: false,
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
    },
    error: { message: "must NOT be valid" },
};
exports["default"] = def;
//# sourceMappingURL=not.js.map

/***/ }),

/***/ 2490:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: "must match exactly one schema in oneOf",
    params: ({ params }) => (0, codegen_1._) `{passingSchemas: ${params.passing}}`,
};
const def = {
    keyword: "oneOf",
    schemaType: "array",
    trackErrors: true,
    error,
    code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        /* istanbul ignore if */
        if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
            return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        // TODO possibly fail straight away (with warning or exception) if there are two empty always valid schemas
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
            schArr.forEach((sch, i) => {
                let schCxt;
                if ((0, util_1.alwaysValidSchema)(it, sch)) {
                    gen.var(schValid, true);
                }
                else {
                    schCxt = cxt.subschema({
                        keyword: "oneOf",
                        schemaProp: i,
                        compositeRule: true,
                    }, schValid);
                }
                if (i > 0) {
                    gen
                        .if((0, codegen_1._) `${schValid} && ${valid}`)
                        .assign(valid, false)
                        .assign(passing, (0, codegen_1._) `[${passing}, ${i}]`)
                        .else();
                }
                gen.if(schValid, () => {
                    gen.assign(valid, true);
                    gen.assign(passing, i);
                    if (schCxt)
                        cxt.mergeEvaluated(schCxt, codegen_1.Name);
                });
            });
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=oneOf.js.map

/***/ }),

/***/ 664:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const code_1 = __nccwpck_require__(8484);
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const util_2 = __nccwpck_require__(4464);
const def = {
    keyword: "patternProperties",
    type: "object",
    schemaType: "object",
    code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns.length === 0 ||
            (alwaysValidPatterns.length === patterns.length &&
                (!it.opts.unevaluated || it.props === true))) {
            return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
            it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
            for (const pat of patterns) {
                if (checkProperties)
                    checkMatchingProperties(pat);
                if (it.allErrors) {
                    validateProperties(pat);
                }
                else {
                    gen.var(valid, true); // TODO var
                    validateProperties(pat);
                    gen.if(valid);
                }
            }
        }
        function checkMatchingProperties(pat) {
            for (const prop in checkProperties) {
                if (new RegExp(pat).test(prop)) {
                    (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
                }
            }
        }
        function validateProperties(pat) {
            gen.forIn("key", data, (key) => {
                gen.if((0, codegen_1._) `${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
                    const alwaysValid = alwaysValidPatterns.includes(pat);
                    if (!alwaysValid) {
                        cxt.subschema({
                            keyword: "patternProperties",
                            schemaProp: pat,
                            dataProp: key,
                            dataPropType: util_2.Type.Str,
                        }, valid);
                    }
                    if (it.opts.unevaluated && props !== true) {
                        gen.assign((0, codegen_1._) `${props}[${key}]`, true);
                    }
                    else if (!alwaysValid && !it.allErrors) {
                        // can short-circuit if `unevaluatedProperties` is not supported (opts.next === false)
                        // or if all properties were evaluated (props === true)
                        gen.if((0, codegen_1.not)(valid), () => gen.break());
                    }
                });
            });
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=patternProperties.js.map

/***/ }),

/***/ 6467:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const items_1 = __nccwpck_require__(5791);
const def = {
    keyword: "prefixItems",
    type: "array",
    schemaType: ["array"],
    before: "uniqueItems",
    code: (cxt) => (0, items_1.validateTuple)(cxt, "items"),
};
exports["default"] = def;
//# sourceMappingURL=prefixItems.js.map

/***/ }),

/***/ 8778:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const validate_1 = __nccwpck_require__(7881);
const code_1 = __nccwpck_require__(8484);
const util_1 = __nccwpck_require__(4464);
const additionalProperties_1 = __nccwpck_require__(2431);
const def = {
    keyword: "properties",
    type: "object",
    schemaType: "object",
    code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === undefined) {
            additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
            it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
            it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
            return;
        const valid = gen.name("valid");
        for (const prop of properties) {
            if (hasDefault(prop)) {
                applyPropertySchema(prop);
            }
            else {
                gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
                applyPropertySchema(prop);
                if (!it.allErrors)
                    gen.else().var(valid, true);
                gen.endIf();
            }
            cxt.it.definedProperties.add(prop);
            cxt.ok(valid);
        }
        function hasDefault(prop) {
            return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== undefined;
        }
        function applyPropertySchema(prop) {
            cxt.subschema({
                keyword: "properties",
                schemaProp: prop,
                dataProp: prop,
            }, valid);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=properties.js.map

/***/ }),

/***/ 1372:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: "property name must be valid",
    params: ({ params }) => (0, codegen_1._) `{propertyName: ${params.propertyName}}`,
};
const def = {
    keyword: "propertyNames",
    type: "object",
    schemaType: ["object", "boolean"],
    error,
    code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
            return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
            cxt.setParams({ propertyName: key });
            cxt.subschema({
                keyword: "propertyNames",
                data: key,
                dataTypes: ["string"],
                propertyName: key,
                compositeRule: true,
            }, valid);
            gen.if((0, codegen_1.not)(valid), () => {
                cxt.error(true);
                if (!it.allErrors)
                    gen.break();
            });
        });
        cxt.ok(valid);
    },
};
exports["default"] = def;
//# sourceMappingURL=propertyNames.js.map

/***/ }),

/***/ 6829:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: ["then", "else"],
    schemaType: ["object", "boolean"],
    code({ keyword, parentSchema, it }) {
        if (parentSchema.if === undefined)
            (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
    },
};
exports["default"] = def;
//# sourceMappingURL=thenElse.js.map

/***/ }),

/***/ 8484:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const names_1 = __nccwpck_require__(630);
const util_2 = __nccwpck_require__(4464);
function checkReportMissingProp(cxt, prop) {
    const { gen, data, it } = cxt;
    gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._) `${prop}` }, true);
        cxt.error();
    });
}
exports.checkReportMissingProp = checkReportMissingProp;
function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
    return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._) `${missing} = ${prop}`)));
}
exports.checkMissingProp = checkMissingProp;
function reportMissingProp(cxt, missing) {
    cxt.setParams({ missingProperty: missing }, true);
    cxt.error();
}
exports.reportMissingProp = reportMissingProp;
function hasPropFunc(gen) {
    return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._) `Object.prototype.hasOwnProperty`,
    });
}
exports.hasPropFunc = hasPropFunc;
function isOwnProperty(gen, data, property) {
    return (0, codegen_1._) `${hasPropFunc(gen)}.call(${data}, ${property})`;
}
exports.isOwnProperty = isOwnProperty;
function propertyInData(gen, data, property, ownProperties) {
    const cond = (0, codegen_1._) `${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
    return ownProperties ? (0, codegen_1._) `${cond} && ${isOwnProperty(gen, data, property)}` : cond;
}
exports.propertyInData = propertyInData;
function noPropertyInData(gen, data, property, ownProperties) {
    const cond = (0, codegen_1._) `${data}${(0, codegen_1.getProperty)(property)} === undefined`;
    return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
}
exports.noPropertyInData = noPropertyInData;
function allSchemaProperties(schemaMap) {
    return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
}
exports.allSchemaProperties = allSchemaProperties;
function schemaProperties(it, schemaMap) {
    return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
}
exports.schemaProperties = schemaProperties;
function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
    const dataAndSchema = passSchema ? (0, codegen_1._) `${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
    const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData],
    ];
    if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
    const args = (0, codegen_1._) `${dataAndSchema}, ${gen.object(...valCxt)}`;
    return context !== codegen_1.nil ? (0, codegen_1._) `${func}.call(${context}, ${args})` : (0, codegen_1._) `${func}(${args})`;
}
exports.callValidateCode = callValidateCode;
const newRegExp = (0, codegen_1._) `new RegExp`;
function usePattern({ gen, it: { opts } }, pattern) {
    const u = opts.unicodeRegExp ? "u" : "";
    const { regExp } = opts.code;
    const rx = regExp(pattern, u);
    return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._) `${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`,
    });
}
exports.usePattern = usePattern;
function validateArray(cxt) {
    const { gen, data, keyword, it } = cxt;
    const valid = gen.name("valid");
    if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
    }
    gen.var(valid, true);
    validateItems(() => gen.break());
    return valid;
    function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._) `${data}.length`);
        gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
                keyword,
                dataProp: i,
                dataPropType: util_1.Type.Num,
            }, valid);
            gen.if((0, codegen_1.not)(valid), notValid);
        });
    }
}
exports.validateArray = validateArray;
function validateUnion(cxt) {
    const { gen, schema, keyword, it } = cxt;
    /* istanbul ignore if */
    if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
    const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
    if (alwaysValid && !it.opts.unevaluated)
        return;
    const valid = gen.let("valid", false);
    const schValid = gen.name("_valid");
    gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
            keyword,
            schemaProp: i,
            compositeRule: true,
        }, schValid);
        gen.assign(valid, (0, codegen_1._) `${valid} || ${schValid}`);
        const merged = cxt.mergeValidEvaluated(schCxt, schValid);
        // can short-circuit if `unevaluatedProperties/Items` not supported (opts.unevaluated !== true)
        // or if all properties and items were evaluated (it.props === true && it.items === true)
        if (!merged)
            gen.if((0, codegen_1.not)(valid));
    }));
    cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
}
exports.validateUnion = validateUnion;
//# sourceMappingURL=code.js.map

/***/ }),

/***/ 9872:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const def = {
    keyword: "id",
    code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
    },
};
exports["default"] = def;
//# sourceMappingURL=id.js.map

/***/ }),

/***/ 7397:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const id_1 = __nccwpck_require__(9872);
const ref_1 = __nccwpck_require__(2996);
const core = [
    "$schema",
    "$id",
    "$defs",
    "$vocabulary",
    { keyword: "$comment" },
    "definitions",
    id_1.default,
    ref_1.default,
];
exports["default"] = core;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 2996:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.callRef = exports.getValidate = void 0;
const ref_error_1 = __nccwpck_require__(3162);
const code_1 = __nccwpck_require__(8484);
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const compile_1 = __nccwpck_require__(2718);
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: "$ref",
    schemaType: "string",
    code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
            return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
        if (schOrEnv === undefined)
            throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
            return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
            if (env === root)
                return callRef(cxt, validateName, env, env.$async);
            const rootName = gen.scopeValue("root", { ref: root });
            return callRef(cxt, (0, codegen_1._) `${rootName}.validate`, root, root.$async);
        }
        function callValidate(sch) {
            const v = getValidate(cxt, sch);
            callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
            const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
            const valid = gen.name("valid");
            const schCxt = cxt.subschema({
                schema: sch,
                dataTypes: [],
                schemaPath: codegen_1.nil,
                topSchemaRef: schName,
                errSchemaPath: $ref,
            }, valid);
            cxt.mergeEvaluated(schCxt);
            cxt.ok(valid);
        }
    },
};
function getValidate(cxt, sch) {
    const { gen } = cxt;
    return sch.validate
        ? gen.scopeValue("validate", { ref: sch.validate })
        : (0, codegen_1._) `${gen.scopeValue("wrapper", { ref: sch })}.validate`;
}
exports.getValidate = getValidate;
function callRef(cxt, v, sch, $async) {
    const { gen, it } = cxt;
    const { allErrors, schemaEnv: env, opts } = it;
    const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
    if ($async)
        callAsyncRef();
    else
        callSyncRef();
    function callAsyncRef() {
        if (!env.$async)
            throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
            gen.code((0, codegen_1._) `await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
            addEvaluatedFrom(v); // TODO will not work with async, it has to be returned with the result
            if (!allErrors)
                gen.assign(valid, true);
        }, (e) => {
            gen.if((0, codegen_1._) `!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
            addErrorsFrom(e);
            if (!allErrors)
                gen.assign(valid, false);
        });
        cxt.ok(valid);
    }
    function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
    }
    function addErrorsFrom(source) {
        const errs = (0, codegen_1._) `${source}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._) `${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`); // TODO tagged
        gen.assign(names_1.default.errors, (0, codegen_1._) `${names_1.default.vErrors}.length`);
    }
    function addEvaluatedFrom(source) {
        var _a;
        if (!it.opts.unevaluated)
            return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        // TODO refactor
        if (it.props !== true) {
            if (schEvaluated && !schEvaluated.dynamicProps) {
                if (schEvaluated.props !== undefined) {
                    it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
                }
            }
            else {
                const props = gen.var("props", (0, codegen_1._) `${source}.evaluated.props`);
                it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
            }
        }
        if (it.items !== true) {
            if (schEvaluated && !schEvaluated.dynamicItems) {
                if (schEvaluated.items !== undefined) {
                    it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
                }
            }
            else {
                const items = gen.var("items", (0, codegen_1._) `${source}.evaluated.items`);
                it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
            }
        }
    }
}
exports.callRef = callRef;
exports["default"] = def;
//# sourceMappingURL=ref.js.map

/***/ }),

/***/ 8886:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const types_1 = __nccwpck_require__(7115);
const compile_1 = __nccwpck_require__(2718);
const ref_error_1 = __nccwpck_require__(3162);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag
        ? `tag "${tagName}" must be string`
        : `value of tag "${tagName}" must be in oneOf`,
    params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._) `{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`,
};
const def = {
    keyword: "discriminator",
    type: "object",
    schemaType: "object",
    error,
    code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
            throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
            throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
            throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
            throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._) `${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._) `typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
            const mapping = getMapping();
            gen.if(false);
            for (const tagValue in mapping) {
                gen.elseIf((0, codegen_1._) `${tag} === ${tagValue}`);
                gen.assign(valid, applyTagSchema(mapping[tagValue]));
            }
            gen.else();
            cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
            gen.endIf();
        }
        function applyTagSchema(schemaProp) {
            const _valid = gen.name("valid");
            const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
            cxt.mergeEvaluated(schCxt, codegen_1.Name);
            return _valid;
        }
        function getMapping() {
            var _a;
            const oneOfMapping = {};
            const topRequired = hasRequired(parentSchema);
            let tagRequired = true;
            for (let i = 0; i < oneOf.length; i++) {
                let sch = oneOf[i];
                if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
                    const ref = sch.$ref;
                    sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
                    if (sch instanceof compile_1.SchemaEnv)
                        sch = sch.schema;
                    if (sch === undefined)
                        throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
                }
                const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
                if (typeof propSch != "object") {
                    throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
                }
                tagRequired = tagRequired && (topRequired || hasRequired(sch));
                addMappings(propSch, i);
            }
            if (!tagRequired)
                throw new Error(`discriminator: "${tagName}" must be required`);
            return oneOfMapping;
            function hasRequired({ required }) {
                return Array.isArray(required) && required.includes(tagName);
            }
            function addMappings(sch, i) {
                if (sch.const) {
                    addMapping(sch.const, i);
                }
                else if (sch.enum) {
                    for (const tagValue of sch.enum) {
                        addMapping(tagValue, i);
                    }
                }
                else {
                    throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
                }
            }
            function addMapping(tagValue, i) {
                if (typeof tagValue != "string" || tagValue in oneOfMapping) {
                    throw new Error(`discriminator: "${tagName}" values must be unique strings`);
                }
                oneOfMapping[tagValue] = i;
            }
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 7115:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.DiscrError = void 0;
var DiscrError;
(function (DiscrError) {
    DiscrError["Tag"] = "tag";
    DiscrError["Mapping"] = "mapping";
})(DiscrError || (exports.DiscrError = DiscrError = {}));
//# sourceMappingURL=types.js.map

/***/ }),

/***/ 4298:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const core_1 = __nccwpck_require__(7397);
const validation_1 = __nccwpck_require__(5481);
const applicator_1 = __nccwpck_require__(8775);
const dynamic_1 = __nccwpck_require__(9923);
const next_1 = __nccwpck_require__(7844);
const unevaluated_1 = __nccwpck_require__(2010);
const format_1 = __nccwpck_require__(2601);
const metadata_1 = __nccwpck_require__(6620);
const draft2020Vocabularies = [
    dynamic_1.default,
    core_1.default,
    validation_1.default,
    (0, applicator_1.default)(true),
    format_1.default,
    metadata_1.metadataVocabulary,
    metadata_1.contentVocabulary,
    next_1.default,
    unevaluated_1.default,
];
exports["default"] = draft2020Vocabularies;
//# sourceMappingURL=draft2020.js.map

/***/ }),

/***/ 9941:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const core_1 = __nccwpck_require__(7397);
const validation_1 = __nccwpck_require__(5481);
const applicator_1 = __nccwpck_require__(8775);
const format_1 = __nccwpck_require__(2601);
const metadata_1 = __nccwpck_require__(6620);
const draft7Vocabularies = [
    core_1.default,
    validation_1.default,
    (0, applicator_1.default)(),
    format_1.default,
    metadata_1.metadataVocabulary,
    metadata_1.contentVocabulary,
];
exports["default"] = draft7Vocabularies;
//# sourceMappingURL=draft7.js.map

/***/ }),

/***/ 8639:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.dynamicAnchor = void 0;
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const compile_1 = __nccwpck_require__(2718);
const ref_1 = __nccwpck_require__(2996);
const def = {
    keyword: "$dynamicAnchor",
    schemaType: "string",
    code: (cxt) => dynamicAnchor(cxt, cxt.schema),
};
function dynamicAnchor(cxt, anchor) {
    const { gen, it } = cxt;
    it.schemaEnv.root.dynamicAnchors[anchor] = true;
    const v = (0, codegen_1._) `${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`;
    const validate = it.errSchemaPath === "#" ? it.validateName : _getValidate(cxt);
    gen.if((0, codegen_1._) `!${v}`, () => gen.assign(v, validate));
}
exports.dynamicAnchor = dynamicAnchor;
function _getValidate(cxt) {
    const { schemaEnv, schema, self } = cxt.it;
    const { root, baseId, localRefs, meta } = schemaEnv.root;
    const { schemaId } = self.opts;
    const sch = new compile_1.SchemaEnv({ schema, schemaId, root, baseId, localRefs, meta });
    compile_1.compileSchema.call(self, sch);
    return (0, ref_1.getValidate)(cxt, sch);
}
exports["default"] = def;
//# sourceMappingURL=dynamicAnchor.js.map

/***/ }),

/***/ 5065:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.dynamicRef = void 0;
const codegen_1 = __nccwpck_require__(1436);
const names_1 = __nccwpck_require__(630);
const ref_1 = __nccwpck_require__(2996);
const def = {
    keyword: "$dynamicRef",
    schemaType: "string",
    code: (cxt) => dynamicRef(cxt, cxt.schema),
};
function dynamicRef(cxt, ref) {
    const { gen, keyword, it } = cxt;
    if (ref[0] !== "#")
        throw new Error(`"${keyword}" only supports hash fragment reference`);
    const anchor = ref.slice(1);
    if (it.allErrors) {
        _dynamicRef();
    }
    else {
        const valid = gen.let("valid", false);
        _dynamicRef(valid);
        cxt.ok(valid);
    }
    function _dynamicRef(valid) {
        // TODO the assumption here is that `recursiveRef: #` always points to the root
        // of the schema object, which is not correct, because there may be $id that
        // makes # point to it, and the target schema may not contain dynamic/recursiveAnchor.
        // Because of that 2 tests in recursiveRef.json fail.
        // This is a similar problem to #815 (`$id` doesn't alter resolution scope for `{ "$ref": "#" }`).
        // (This problem is not tested in JSON-Schema-Test-Suite)
        if (it.schemaEnv.root.dynamicAnchors[anchor]) {
            const v = gen.let("_v", (0, codegen_1._) `${names_1.default.dynamicAnchors}${(0, codegen_1.getProperty)(anchor)}`);
            gen.if(v, _callRef(v, valid), _callRef(it.validateName, valid));
        }
        else {
            _callRef(it.validateName, valid)();
        }
    }
    function _callRef(validate, valid) {
        return valid
            ? () => gen.block(() => {
                (0, ref_1.callRef)(cxt, validate);
                gen.let(valid, true);
            })
            : () => (0, ref_1.callRef)(cxt, validate);
    }
}
exports.dynamicRef = dynamicRef;
exports["default"] = def;
//# sourceMappingURL=dynamicRef.js.map

/***/ }),

/***/ 9923:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dynamicAnchor_1 = __nccwpck_require__(8639);
const dynamicRef_1 = __nccwpck_require__(5065);
const recursiveAnchor_1 = __nccwpck_require__(9982);
const recursiveRef_1 = __nccwpck_require__(1794);
const dynamic = [dynamicAnchor_1.default, dynamicRef_1.default, recursiveAnchor_1.default, recursiveRef_1.default];
exports["default"] = dynamic;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 9982:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dynamicAnchor_1 = __nccwpck_require__(8639);
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: "$recursiveAnchor",
    schemaType: "boolean",
    code(cxt) {
        if (cxt.schema)
            (0, dynamicAnchor_1.dynamicAnchor)(cxt, "");
        else
            (0, util_1.checkStrictMode)(cxt.it, "$recursiveAnchor: false is ignored");
    },
};
exports["default"] = def;
//# sourceMappingURL=recursiveAnchor.js.map

/***/ }),

/***/ 1794:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dynamicRef_1 = __nccwpck_require__(5065);
const def = {
    keyword: "$recursiveRef",
    schemaType: "string",
    code: (cxt) => (0, dynamicRef_1.dynamicRef)(cxt, cxt.schema),
};
exports["default"] = def;
//# sourceMappingURL=recursiveRef.js.map

/***/ }),

/***/ 6402:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const error = {
    message: ({ schemaCode }) => (0, codegen_1.str) `must match format "${schemaCode}"`,
    params: ({ schemaCode }) => (0, codegen_1._) `{format: ${schemaCode}}`,
};
const def = {
    keyword: "format",
    type: ["number", "string"],
    schemaType: "string",
    $data: true,
    error,
    code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
            return;
        if ($data)
            validate$DataFormat();
        else
            validateFormat();
        function validate$DataFormat() {
            const fmts = gen.scopeValue("formats", {
                ref: self.formats,
                code: opts.code.formats,
            });
            const fDef = gen.const("fDef", (0, codegen_1._) `${fmts}[${schemaCode}]`);
            const fType = gen.let("fType");
            const format = gen.let("format");
            // TODO simplify
            gen.if((0, codegen_1._) `typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._) `${fDef}.type || "string"`).assign(format, (0, codegen_1._) `${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._) `"string"`).assign(format, fDef));
            cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
            function unknownFmt() {
                if (opts.strictSchema === false)
                    return codegen_1.nil;
                return (0, codegen_1._) `${schemaCode} && !${format}`;
            }
            function invalidFmt() {
                const callFormat = schemaEnv.$async
                    ? (0, codegen_1._) `(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))`
                    : (0, codegen_1._) `${format}(${data})`;
                const validData = (0, codegen_1._) `(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
                return (0, codegen_1._) `${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
            }
        }
        function validateFormat() {
            const formatDef = self.formats[schema];
            if (!formatDef) {
                unknownFormat();
                return;
            }
            if (formatDef === true)
                return;
            const [fmtType, format, fmtRef] = getFormat(formatDef);
            if (fmtType === ruleType)
                cxt.pass(validCondition());
            function unknownFormat() {
                if (opts.strictSchema === false) {
                    self.logger.warn(unknownMsg());
                    return;
                }
                throw new Error(unknownMsg());
                function unknownMsg() {
                    return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
                }
            }
            function getFormat(fmtDef) {
                const code = fmtDef instanceof RegExp
                    ? (0, codegen_1.regexpCode)(fmtDef)
                    : opts.code.formats
                        ? (0, codegen_1._) `${opts.code.formats}${(0, codegen_1.getProperty)(schema)}`
                        : undefined;
                const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code });
                if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
                    return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._) `${fmt}.validate`];
                }
                return ["string", fmtDef, fmt];
            }
            function validCondition() {
                if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
                    if (!schemaEnv.$async)
                        throw new Error("async format in sync schema");
                    return (0, codegen_1._) `await ${fmtRef}(${data})`;
                }
                return typeof format == "function" ? (0, codegen_1._) `${fmtRef}(${data})` : (0, codegen_1._) `${fmtRef}.test(${data})`;
            }
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=format.js.map

/***/ }),

/***/ 2601:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const format_1 = __nccwpck_require__(6402);
const format = [format_1.default];
exports["default"] = format;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 6620:
/***/ ((__unused_webpack_module, exports) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
exports.contentVocabulary = exports.metadataVocabulary = void 0;
exports.metadataVocabulary = [
    "title",
    "description",
    "default",
    "deprecated",
    "readOnly",
    "writeOnly",
    "examples",
];
exports.contentVocabulary = [
    "contentMediaType",
    "contentEncoding",
    "contentSchema",
];
//# sourceMappingURL=metadata.js.map

/***/ }),

/***/ 7844:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dependentRequired_1 = __nccwpck_require__(643);
const dependentSchemas_1 = __nccwpck_require__(3818);
const limitContains_1 = __nccwpck_require__(3907);
const next = [dependentRequired_1.default, dependentSchemas_1.default, limitContains_1.default];
exports["default"] = next;
//# sourceMappingURL=next.js.map

/***/ }),

/***/ 2010:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const unevaluatedProperties_1 = __nccwpck_require__(6855);
const unevaluatedItems_1 = __nccwpck_require__(4144);
const unevaluated = [unevaluatedProperties_1.default, unevaluatedItems_1.default];
exports["default"] = unevaluated;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 4144:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params: { len } }) => (0, codegen_1.str) `must NOT have more than ${len} items`,
    params: ({ params: { len } }) => (0, codegen_1._) `{limit: ${len}}`,
};
const def = {
    keyword: "unevaluatedItems",
    type: "array",
    schemaType: ["boolean", "object"],
    error,
    code(cxt) {
        const { gen, schema, data, it } = cxt;
        const items = it.items || 0;
        if (items === true)
            return;
        const len = gen.const("len", (0, codegen_1._) `${data}.length`);
        if (schema === false) {
            cxt.setParams({ len: items });
            cxt.fail((0, codegen_1._) `${len} > ${items}`);
        }
        else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.var("valid", (0, codegen_1._) `${len} <= ${items}`);
            gen.if((0, codegen_1.not)(valid), () => validateItems(valid, items));
            cxt.ok(valid);
        }
        it.items = true;
        function validateItems(valid, from) {
            gen.forRange("i", from, len, (i) => {
                cxt.subschema({ keyword: "unevaluatedItems", dataProp: i, dataPropType: util_1.Type.Num }, valid);
                if (!it.allErrors)
                    gen.if((0, codegen_1.not)(valid), () => gen.break());
            });
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=unevaluatedItems.js.map

/***/ }),

/***/ 6855:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const names_1 = __nccwpck_require__(630);
const error = {
    message: "must NOT have unevaluated properties",
    params: ({ params }) => (0, codegen_1._) `{unevaluatedProperty: ${params.unevaluatedProperty}}`,
};
const def = {
    keyword: "unevaluatedProperties",
    type: "object",
    schemaType: ["boolean", "object"],
    trackErrors: true,
    error,
    code(cxt) {
        const { gen, schema, data, errsCount, it } = cxt;
        /* istanbul ignore if */
        if (!errsCount)
            throw new Error("ajv implementation error");
        const { allErrors, props } = it;
        if (props instanceof codegen_1.Name) {
            gen.if((0, codegen_1._) `${props} !== true`, () => gen.forIn("key", data, (key) => gen.if(unevaluatedDynamic(props, key), () => unevaluatedPropCode(key))));
        }
        else if (props !== true) {
            gen.forIn("key", data, (key) => props === undefined
                ? unevaluatedPropCode(key)
                : gen.if(unevaluatedStatic(props, key), () => unevaluatedPropCode(key)));
        }
        it.props = true;
        cxt.ok((0, codegen_1._) `${errsCount} === ${names_1.default.errors}`);
        function unevaluatedPropCode(key) {
            if (schema === false) {
                cxt.setParams({ unevaluatedProperty: key });
                cxt.error();
                if (!allErrors)
                    gen.break();
                return;
            }
            if (!(0, util_1.alwaysValidSchema)(it, schema)) {
                const valid = gen.name("valid");
                cxt.subschema({
                    keyword: "unevaluatedProperties",
                    dataProp: key,
                    dataPropType: util_1.Type.Str,
                }, valid);
                if (!allErrors)
                    gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
        }
        function unevaluatedDynamic(evaluatedProps, key) {
            return (0, codegen_1._) `!${evaluatedProps} || !${evaluatedProps}[${key}]`;
        }
        function unevaluatedStatic(evaluatedProps, key) {
            const ps = [];
            for (const p in evaluatedProps) {
                if (evaluatedProps[p] === true)
                    ps.push((0, codegen_1._) `${key} !== ${p}`);
            }
            return (0, codegen_1.and)(...ps);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=unevaluatedProperties.js.map

/***/ }),

/***/ 8026:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const equal_1 = __nccwpck_require__(4951);
const error = {
    message: "must be equal to constant",
    params: ({ schemaCode }) => (0, codegen_1._) `{allowedValue: ${schemaCode}}`,
};
const def = {
    keyword: "const",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || (schema && typeof schema == "object")) {
            cxt.fail$data((0, codegen_1._) `!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        }
        else {
            cxt.fail((0, codegen_1._) `${schema} !== ${data}`);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=const.js.map

/***/ }),

/***/ 643:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dependencies_1 = __nccwpck_require__(5826);
const def = {
    keyword: "dependentRequired",
    type: "object",
    schemaType: "object",
    error: dependencies_1.error,
    code: (cxt) => (0, dependencies_1.validatePropertyDeps)(cxt),
};
exports["default"] = def;
//# sourceMappingURL=dependentRequired.js.map

/***/ }),

/***/ 3200:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const equal_1 = __nccwpck_require__(4951);
const error = {
    message: "must be equal to one of the allowed values",
    params: ({ schemaCode }) => (0, codegen_1._) `{allowedValues: ${schemaCode}}`,
};
const def = {
    keyword: "enum",
    schemaType: "array",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
            throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => (eql !== null && eql !== void 0 ? eql : (eql = (0, util_1.useFunc)(gen, equal_1.default)));
        let valid;
        if (useLoop || $data) {
            valid = gen.let("valid");
            cxt.block$data(valid, loopEnum);
        }
        else {
            /* istanbul ignore if */
            if (!Array.isArray(schema))
                throw new Error("ajv implementation error");
            const vSchema = gen.const("vSchema", schemaCode);
            valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
            gen.assign(valid, false);
            gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._) `${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
            const sch = schema[i];
            return typeof sch === "object" && sch !== null
                ? (0, codegen_1._) `${getEql()}(${data}, ${vSchema}[${i}])`
                : (0, codegen_1._) `${data} === ${sch}`;
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=enum.js.map

/***/ }),

/***/ 5481:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const limitNumber_1 = __nccwpck_require__(3723);
const multipleOf_1 = __nccwpck_require__(8132);
const limitLength_1 = __nccwpck_require__(6962);
const pattern_1 = __nccwpck_require__(6023);
const limitProperties_1 = __nccwpck_require__(895);
const required_1 = __nccwpck_require__(4504);
const limitItems_1 = __nccwpck_require__(6296);
const uniqueItems_1 = __nccwpck_require__(5132);
const const_1 = __nccwpck_require__(8026);
const enum_1 = __nccwpck_require__(3200);
const validation = [
    // number
    limitNumber_1.default,
    multipleOf_1.default,
    // string
    limitLength_1.default,
    pattern_1.default,
    // object
    limitProperties_1.default,
    required_1.default,
    // array
    limitItems_1.default,
    uniqueItems_1.default,
    // any
    { keyword: "type", schemaType: ["string", "array"] },
    { keyword: "nullable", schemaType: "boolean" },
    const_1.default,
    enum_1.default,
];
exports["default"] = validation;
//# sourceMappingURL=index.js.map

/***/ }),

/***/ 3907:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const util_1 = __nccwpck_require__(4464);
const def = {
    keyword: ["maxContains", "minContains"],
    type: "array",
    schemaType: "number",
    code({ keyword, parentSchema, it }) {
        if (parentSchema.contains === undefined) {
            (0, util_1.checkStrictMode)(it, `"${keyword}" without "contains" is ignored`);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=limitContains.js.map

/***/ }),

/***/ 6296:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const error = {
    message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str) `must NOT have ${comp} than ${schemaCode} items`;
    },
    params: ({ schemaCode }) => (0, codegen_1._) `{limit: ${schemaCode}}`,
};
const def = {
    keyword: ["maxItems", "minItems"],
    type: "array",
    schemaType: "number",
    $data: true,
    error,
    code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._) `${data}.length ${op} ${schemaCode}`);
    },
};
exports["default"] = def;
//# sourceMappingURL=limitItems.js.map

/***/ }),

/***/ 6962:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const ucs2length_1 = __nccwpck_require__(6214);
const error = {
    message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str) `must NOT have ${comp} than ${schemaCode} characters`;
    },
    params: ({ schemaCode }) => (0, codegen_1._) `{limit: ${schemaCode}}`,
};
const def = {
    keyword: ["maxLength", "minLength"],
    type: "string",
    schemaType: "number",
    $data: true,
    error,
    code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._) `${data}.length` : (0, codegen_1._) `${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._) `${len} ${op} ${schemaCode}`);
    },
};
exports["default"] = def;
//# sourceMappingURL=limitLength.js.map

/***/ }),

/***/ 3723:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const ops = codegen_1.operators;
const KWDs = {
    maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
    minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
    exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
    exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE },
};
const error = {
    message: ({ keyword, schemaCode }) => (0, codegen_1.str) `must be ${KWDs[keyword].okStr} ${schemaCode}`,
    params: ({ keyword, schemaCode }) => (0, codegen_1._) `{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`,
};
const def = {
    keyword: Object.keys(KWDs),
    type: "number",
    schemaType: "number",
    $data: true,
    error,
    code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._) `${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
    },
};
exports["default"] = def;
//# sourceMappingURL=limitNumber.js.map

/***/ }),

/***/ 895:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const error = {
    message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str) `must NOT have ${comp} than ${schemaCode} properties`;
    },
    params: ({ schemaCode }) => (0, codegen_1._) `{limit: ${schemaCode}}`,
};
const def = {
    keyword: ["maxProperties", "minProperties"],
    type: "object",
    schemaType: "number",
    $data: true,
    error,
    code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._) `Object.keys(${data}).length ${op} ${schemaCode}`);
    },
};
exports["default"] = def;
//# sourceMappingURL=limitProperties.js.map

/***/ }),

/***/ 8132:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const codegen_1 = __nccwpck_require__(1436);
const error = {
    message: ({ schemaCode }) => (0, codegen_1.str) `must be multiple of ${schemaCode}`,
    params: ({ schemaCode }) => (0, codegen_1._) `{multipleOf: ${schemaCode}}`,
};
const def = {
    keyword: "multipleOf",
    type: "number",
    schemaType: "number",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        // const bdt = bad$DataType(schemaCode, <string>def.schemaType, $data)
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec
            ? (0, codegen_1._) `Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}`
            : (0, codegen_1._) `${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._) `(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
    },
};
exports["default"] = def;
//# sourceMappingURL=multipleOf.js.map

/***/ }),

/***/ 6023:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const code_1 = __nccwpck_require__(8484);
const util_1 = __nccwpck_require__(4464);
const codegen_1 = __nccwpck_require__(1436);
const error = {
    message: ({ schemaCode }) => (0, codegen_1.str) `must match pattern "${schemaCode}"`,
    params: ({ schemaCode }) => (0, codegen_1._) `{pattern: ${schemaCode}}`,
};
const def = {
    keyword: "pattern",
    type: "string",
    schemaType: "string",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
            const { regExp } = it.opts.code;
            const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._) `new RegExp` : (0, util_1.useFunc)(gen, regExp);
            const valid = gen.let("valid");
            gen.try(() => gen.assign(valid, (0, codegen_1._) `${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
            cxt.fail$data((0, codegen_1._) `!${valid}`);
        }
        else {
            const regExp = (0, code_1.usePattern)(cxt, schema);
            cxt.fail$data((0, codegen_1._) `!${regExp}.test(${data})`);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=pattern.js.map

/***/ }),

/***/ 4504:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const code_1 = __nccwpck_require__(8484);
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const error = {
    message: ({ params: { missingProperty } }) => (0, codegen_1.str) `must have required property '${missingProperty}'`,
    params: ({ params: { missingProperty } }) => (0, codegen_1._) `{missingProperty: ${missingProperty}}`,
};
const def = {
    keyword: "required",
    type: "object",
    schemaType: "array",
    $data: true,
    error,
    code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
            return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
            allErrorsMode();
        else
            exitOnErrorMode();
        if (opts.strictRequired) {
            const props = cxt.parentSchema.properties;
            const { definedProperties } = cxt.it;
            for (const requiredKey of schema) {
                if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === undefined && !definedProperties.has(requiredKey)) {
                    const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
                    const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
                    (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
                }
            }
        }
        function allErrorsMode() {
            if (useLoop || $data) {
                cxt.block$data(codegen_1.nil, loopAllRequired);
            }
            else {
                for (const prop of schema) {
                    (0, code_1.checkReportMissingProp)(cxt, prop);
                }
            }
        }
        function exitOnErrorMode() {
            const missing = gen.let("missing");
            if (useLoop || $data) {
                const valid = gen.let("valid", true);
                cxt.block$data(valid, () => loopUntilMissing(missing, valid));
                cxt.ok(valid);
            }
            else {
                gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
                (0, code_1.reportMissingProp)(cxt, missing);
                gen.else();
            }
        }
        function loopAllRequired() {
            gen.forOf("prop", schemaCode, (prop) => {
                cxt.setParams({ missingProperty: prop });
                gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
            });
        }
        function loopUntilMissing(missing, valid) {
            cxt.setParams({ missingProperty: missing });
            gen.forOf(missing, schemaCode, () => {
                gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
                gen.if((0, codegen_1.not)(valid), () => {
                    cxt.error();
                    gen.break();
                });
            }, codegen_1.nil);
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=required.js.map

/***/ }),

/***/ 5132:
/***/ ((__unused_webpack_module, exports, __nccwpck_require__) => {


Object.defineProperty(exports, "__esModule", ({ value: true }));
const dataType_1 = __nccwpck_require__(6685);
const codegen_1 = __nccwpck_require__(1436);
const util_1 = __nccwpck_require__(4464);
const equal_1 = __nccwpck_require__(4951);
const error = {
    message: ({ params: { i, j } }) => (0, codegen_1.str) `must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
    params: ({ params: { i, j } }) => (0, codegen_1._) `{i: ${i}, j: ${j}}`,
};
const def = {
    keyword: "uniqueItems",
    type: "array",
    schemaType: "boolean",
    $data: true,
    error,
    code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
            return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._) `${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
            const i = gen.let("i", (0, codegen_1._) `${data}.length`);
            const j = gen.let("j");
            cxt.setParams({ i, j });
            gen.assign(valid, true);
            gen.if((0, codegen_1._) `${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
            return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
            const item = gen.name("item");
            const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
            const indices = gen.const("indices", (0, codegen_1._) `{}`);
            gen.for((0, codegen_1._) `;${i}--;`, () => {
                gen.let(item, (0, codegen_1._) `${data}[${i}]`);
                gen.if(wrongType, (0, codegen_1._) `continue`);
                if (itemTypes.length > 1)
                    gen.if((0, codegen_1._) `typeof ${item} == "string"`, (0, codegen_1._) `${item} += "_"`);
                gen
                    .if((0, codegen_1._) `typeof ${indices}[${item}] == "number"`, () => {
                    gen.assign(j, (0, codegen_1._) `${indices}[${item}]`);
                    cxt.error();
                    gen.assign(valid, false).break();
                })
                    .code((0, codegen_1._) `${indices}[${item}] = ${i}`);
            });
        }
        function loopN2(i, j) {
            const eql = (0, util_1.useFunc)(gen, equal_1.default);
            const outer = gen.name("outer");
            gen.label(outer).for((0, codegen_1._) `;${i}--;`, () => gen.for((0, codegen_1._) `${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._) `${eql}(${data}[${i}], ${data}[${j}])`, () => {
                cxt.error();
                gen.assign(valid, false).break(outer);
            })));
        }
    },
};
exports["default"] = def;
//# sourceMappingURL=uniqueItems.js.map

/***/ }),

/***/ 3430:
/***/ ((module) => {



// do not edit .js files directly - edit src/index.jst



module.exports = function equal(a, b) {
  if (a === b) return true;

  if (a && b && typeof a == 'object' && typeof b == 'object') {
    if (a.constructor !== b.constructor) return false;

    var length, i, keys;
    if (Array.isArray(a)) {
      length = a.length;
      if (length != b.length) return false;
      for (i = length; i-- !== 0;)
        if (!equal(a[i], b[i])) return false;
      return true;
    }



    if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
    if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
    if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();

    keys = Object.keys(a);
    length = keys.length;
    if (length !== Object.keys(b).length) return false;

    for (i = length; i-- !== 0;)
      if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;

    for (i = length; i-- !== 0;) {
      var key = keys[i];

      if (!equal(a[key], b[key])) return false;
    }

    return true;
  }

  // true if both NaN, false otherwise
  return a!==a && b!==b;
};


/***/ }),

/***/ 1167:
/***/ ((module) => {



var traverse = module.exports = function (schema, opts, cb) {
  // Legacy support for v0.3.1 and earlier.
  if (typeof opts == 'function') {
    cb = opts;
    opts = {};
  }

  cb = opts.cb || cb;
  var pre = (typeof cb == 'function') ? cb : cb.pre || function() {};
  var post = cb.post || function() {};

  _traverse(opts, pre, post, schema, '', schema);
};


traverse.keywords = {
  additionalItems: true,
  items: true,
  contains: true,
  additionalProperties: true,
  propertyNames: true,
  not: true,
  if: true,
  then: true,
  else: true
};

traverse.arrayKeywords = {
  items: true,
  allOf: true,
  anyOf: true,
  oneOf: true
};

traverse.propsKeywords = {
  $defs: true,
  definitions: true,
  properties: true,
  patternProperties: true,
  dependencies: true
};

traverse.skipKeywords = {
  default: true,
  enum: true,
  const: true,
  required: true,
  maximum: true,
  minimum: true,
  exclusiveMaximum: true,
  exclusiveMinimum: true,
  multipleOf: true,
  maxLength: true,
  minLength: true,
  pattern: true,
  format: true,
  maxItems: true,
  minItems: true,
  uniqueItems: true,
  maxProperties: true,
  minProperties: true
};


function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
  if (schema && typeof schema == 'object' && !Array.isArray(schema)) {
    pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
    for (var key in schema) {
      var sch = schema[key];
      if (Array.isArray(sch)) {
        if (key in traverse.arrayKeywords) {
          for (var i=0; i<sch.length; i++)
            _traverse(opts, pre, post, sch[i], jsonPtr + '/' + key + '/' + i, rootSchema, jsonPtr, key, schema, i);
        }
      } else if (key in traverse.propsKeywords) {
        if (sch && typeof sch == 'object') {
          for (var prop in sch)
            _traverse(opts, pre, post, sch[prop], jsonPtr + '/' + key + '/' + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
        }
      } else if (key in traverse.keywords || (opts.allKeys && !(key in traverse.skipKeywords))) {
        _traverse(opts, pre, post, sch, jsonPtr + '/' + key, rootSchema, jsonPtr, key, schema);
      }
    }
    post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
  }
}


function escapeJsonPtr(str) {
  return str.replace(/~/g, '~0').replace(/\//g, '~1');
}


/***/ }),

/***/ 7247:
/***/ ((module, __unused_webpack_exports, __nccwpck_require__) => {

module.exports = __nccwpck_require__.p + "ca443be20ae2699c5d29.json";

/***/ }),

/***/ 4352:
/***/ ((module, __unused_webpack_exports, __nccwpck_require__) => {



const { normalizeIPv6, removeDotSegments, removeDotSegmentsRelative, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = __nccwpck_require__(5077)
const { SCHEMES, getSchemeHandler } = __nccwpck_require__(5300)

const VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u
const MALFORMED_SCHEME_ERROR = 'URI scheme is malformed.'
const MALFORMED_HOST_ERROR = 'URI host is malformed.'
// ASCII characters outside the RFC 3986 reg-name set (unreserved, sub-delims
// and "%" for pct-encoded): C0 controls, space, DEL, and "#/:<>?@[\]^`{|}.
const FORBIDDEN_DOMAIN_HOST_CHARACTER = /[\0-\x20"#/:<>?@[\\\]^`{|}\x7F]/u

/**
 * RFC 3986 section 3.1 does not allow percent-encoding in a scheme, so the
 * scheme is validated as-is and never decoded. Decoding would let inert input
 * such as `%6Aavascript:` become a live `javascript:` scheme.
 *
 * @param {string} scheme
 * @returns {string}
 */
function validateScheme (scheme) {
  const stringScheme = String(scheme)
  if (!VALID_SCHEME.test(stringScheme)) {
    throw new TypeError(MALFORMED_SCHEME_ERROR)
  }
  return stringScheme
}

/**
 * @template {import('./types/index').URIComponent|string} T
 * @param {T} uri
 * @param {import('./types/index').Options} [options]
 * @returns {T}
 */
function normalize (uri, options) {
  if (typeof uri === 'string') {
    uri = /** @type {T} */ (normalizeString(uri, options))
  } else if (typeof uri === 'object') {
    uri = /** @type {T} */ (parse(serialize(uri, options), options))
  }
  return uri
}

/**
 * @param {string} baseURI
 * @param {string} relativeURI
 * @param {import('./types/index').Options} [options]
 * @returns {string}
 */
function resolve (baseURI, relativeURI, options) {
  const schemelessOptions = options ? Object.assign({ scheme: 'null' }, options) : { scheme: 'null' }
  const {
    parsed: baseParsed,
    malformedAuthorityOrPort: baseMalformed,
    malformedPercentEncoding: baseMalformedPercentEncoding,
    malformedSchemeSpecific: baseMalformedSchemeSpecific,
    malformedHost: baseMalformedHost,
    malformedScheme: baseMalformedScheme
  } = parseWithStatus(baseURI, schemelessOptions)
  const {
    parsed: relativeParsed,
    malformedAuthorityOrPort: relativeMalformed,
    malformedPercentEncoding: relativeMalformedPercentEncoding,
    malformedSchemeSpecific: relativeMalformedSchemeSpecific,
    malformedHost: relativeMalformedHost,
    malformedScheme: relativeMalformedScheme
  } = parseWithStatus(relativeURI, schemelessOptions)
  if (
    baseMalformed ||
    relativeMalformed ||
    baseMalformedPercentEncoding ||
    relativeMalformedPercentEncoding ||
    baseMalformedSchemeSpecific ||
    relativeMalformedSchemeSpecific ||
    baseMalformedHost ||
    relativeMalformedHost ||
    baseMalformedScheme ||
    relativeMalformedScheme
  ) {
    throw new Error(baseParsed.error || relativeParsed.error || 'URI is malformed.')
  }
  const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true)
  const resolvedSchemeHandler = getSchemeHandler((options && options.scheme) || resolved.scheme)
  const resolvedHost = resolved.host
  const resolvedHostIsIP = resolvedHost !== undefined && resolvedHost !== '' &&
    (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6)
  // Inputs are parsed scheme-neutrally, so delimiters and controls in a domain
  // host are only detected here, once the final scheme is known. They always
  // fail closed, including in percent-encoded hosts.
  if (hasForbiddenDomainHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP)) {
    throw new Error(MALFORMED_HOST_ERROR)
  }
  canonicalizeHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP)
  // Percent escapes in an ASCII reg-name are encoded data. The WHATWG hostname
  // parser can reject them even though fast-uri preserves them safely as RFC
  // 3986 data. A raw non-ASCII host must still fail closed if conversion fails.
  const encodedASCIIHost = resolvedHost && resolvedHost.indexOf('%') !== -1 &&
    !/\P{ASCII}/u.test(resolvedHost)
  if (resolved.error && !encodedASCIIHost) {
    throw new Error(resolved.error)
  }
  schemelessOptions.skipEscape = true
  return serialize(resolved, schemelessOptions)
}

/**
 * @param {import ('./types/index').URIComponent} base
 * @param {import ('./types/index').URIComponent} relative
 * @param {import('./types/index').Options} [options]
 * @param {boolean} [skipNormalization=false]
 * @returns {import ('./types/index').URIComponent}
 */
function resolveComponent (base, relative, options, skipNormalization) {
  /** @type {import('./types/index').URIComponent} */
  const target = {}
  if (!skipNormalization) {
    base = parse(serialize(base, options), options) // normalize base component
    relative = parse(serialize(relative, options), options) // normalize relative component
  }
  options = options || {}

  if (!options.tolerant && relative.scheme) {
    target.scheme = relative.scheme
    // target.authority = relative.authority;
    target.userinfo = relative.userinfo
    target.host = relative.host
    target.port = relative.port
    target.path = removeDotSegments(relative.path || '')
    target.query = relative.query
  } else {
    if (relative.userinfo !== undefined || relative.host !== undefined || relative.port !== undefined) {
      // target.authority = relative.authority;
      target.userinfo = relative.userinfo
      target.host = relative.host
      target.port = relative.port
      target.path = removeDotSegments(relative.path || '')
      target.query = relative.query
    } else {
      if (!relative.path) {
        target.path = base.path
        if (relative.query !== undefined) {
          target.query = relative.query
        } else {
          target.query = base.query
        }
      } else {
        if (relative.path[0] === '/') {
          target.path = removeDotSegments(relative.path)
        } else {
          const baseHasAuthority = base.userinfo !== undefined || base.host !== undefined || base.port !== undefined
          if (baseHasAuthority && !base.path) {
            target.path = '/' + relative.path
          } else if (!base.path) {
            target.path = relative.path
          } else {
            target.path = base.path.slice(0, base.path.lastIndexOf('/') + 1) + relative.path
          }
          target.path = base.scheme === undefined && !baseHasAuthority && target.path[0] !== '/'
            ? removeDotSegmentsRelative(target.path)
            : removeDotSegments(target.path)
        }
        target.query = relative.query
      }
      // target.authority = base.authority;
      target.userinfo = base.userinfo
      target.host = base.host
      target.port = base.port
    }
    target.scheme = base.scheme
  }

  target.fragment = relative.fragment

  return target
}

/**
 * @param {import ('./types/index').URIComponent|string} uriA
 * @param {import ('./types/index').URIComponent|string} uriB
 * @param {import ('./types/index').Options} options
 * @returns {boolean}
 */
function equal (uriA, uriB, options) {
  const normalizedA = normalizeComparableURI(uriA, options)
  const normalizedB = normalizeComparableURI(uriB, options)

  return normalizedA !== undefined && normalizedB !== undefined && normalizedA === normalizedB
}

/**
 * @param {Readonly<import('./types/index').URIComponent>} cmpts
 * @param {import('./types/index').Options} [opts]
 * @returns {string}
 */
function serialize (cmpts, opts) {
  const component = {
    host: cmpts.host,
    scheme: cmpts.scheme,
    userinfo: cmpts.userinfo,
    port: cmpts.port,
    path: cmpts.path,
    query: cmpts.query,
    nid: cmpts.nid,
    nss: cmpts.nss,
    uuid: cmpts.uuid,
    fragment: cmpts.fragment,
    reference: cmpts.reference,
    resourceName: cmpts.resourceName,
    secure: cmpts.secure,
    error: ''
  }
  const options = Object.assign({}, opts)
  const uriTokens = []

  if (component.scheme) {
    component.scheme = validateScheme(component.scheme)
  }

  // find scheme handler
  const schemeHandler = getSchemeHandler(options.scheme || component.scheme)

  // perform scheme specific serialization
  if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options)

  const hasAuthority = component.userinfo !== undefined || component.host !== undefined || component.port !== undefined
  // A reference with no emitted scheme is path-noscheme: a bare ':' in its
  // first path segment would reparse as a scheme (RFC 3986 3.3/4.2). Enforced
  // under skipEscape too (resolve()), so the reapply below gates on this flag.
  const schemelessReference = (component.scheme === undefined || options.reference === 'suffix') && !hasAuthority
  const pathNoScheme = !options.skipEscape && schemelessReference

  if (component.path !== undefined) {
    if (!options.skipEscape) {
      component.path = serializePathEncoding(component.path, pathNoScheme)
    } else {
      component.path = normalizePercentEncoding(component.path)
    }
  }

  if (options.reference !== 'suffix' && component.scheme) {
    // Scheme handlers may replace the scheme during serialization.
    component.scheme = validateScheme(component.scheme)
    uriTokens.push(component.scheme, ':')
  }

  const authority = recomposeAuthority(component)
  if (authority !== undefined) {
    if (options.reference !== 'suffix') {
      uriTokens.push('//')
    }

    uriTokens.push(authority)

    if (component.path && component.path[0] !== '/') {
      uriTokens.push('/')
    }
  }
  if (component.path !== undefined) {
    let s = component.path

    if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
      // A relative-path reference keeps its unresolvable leading ".." segments
      // and must never become root-relative (RFC 3986 section 5.2.4 applies to
      // merged target paths, not to the reference itself).
      s = schemelessReference && s[0] !== '/'
        ? removeDotSegmentsRelative(s)
        : removeDotSegments(s)
    }

    // Dot-segment removal can expose a colon that was not originally in the
    // first segment (for example, "./a:b"). Reapply path-noscheme encoding so
    // the serialized relative reference cannot be reparsed as a URI scheme.
    if (schemelessReference) {
      s = serializePathEncoding(s, true)
    }

    if (
      authority === undefined &&
      s[0] === '/' &&
      s[1] === '/'
    ) {
      // don't allow the path to start with "//"
      s = '/%2F' + s.slice(2)
    }

    uriTokens.push(s)
  }

  if (component.query !== undefined) {
    uriTokens.push('?', encodeQuery(component.query))
  }

  if (component.fragment !== undefined) {
    uriTokens.push('#', encodeFragment(component.fragment))
  }
  return uriTokens.join('')
}

const URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u

// Captures the authority component (between "//" and the next "/", "?" or "#"),
// with or without a scheme prefix, for the literal-backslash rejection below.
const AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/

// Captures the leading authority-introducer region after an optional scheme: a
// run of forward slashes, backslashes, and the characters the WHATWG URL parser
// removes before parsing (TAB U+0009, LF U+000A, CR U+000D). A valid introducer
// is exactly "//". Node treats "\" as "/" on special schemes and strips those
// characters first, so forms like "\\", "/\", "\/", "/<TAB>/", or a leading
// "<TAB>//" reach an authority in Node while fast-uri's URI_PARSE folds them into
// the path group (host confusion / SSRF / redirect bypass).
const AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/

/**
 * @param {import('./types/index').URIComponent} parsed
 * @param {RegExpMatchArray} matches
 * @returns {string|undefined}
 */
function getParseError (parsed, matches) {
  if (matches[2] !== undefined && parsed.path && parsed.path[0] !== '/') {
    return 'URI path must start with "/" when authority is present.'
  }

  if (typeof parsed.port === 'number' && (parsed.port < 0 || parsed.port > 65535)) {
    return 'URI port is malformed.'
  }

  return undefined
}

/**
 * Checks percent syntax without decoding the represented octets. RFC 3986
 * percent-encoding is byte-oriented, so sequences such as `%FF` are valid even
 * though they are not independently valid UTF-8.
 *
 * @param {string|undefined} component
 * @returns {boolean}
 */
function hasMalformedPercentEncoding (component) {
  if (component === undefined) return false

  let percent = component.indexOf('%')
  while (percent !== -1) {
    if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
      return true
    }
    percent = component.indexOf('%', percent + 3)
  }

  return false
}

/**
 * Whether the host is a bracketed IP literal (RFC 3986 `IP-literal`).
 * An unterminated `[` is not a literal, so it must still be validated as a
 * reg-name instead of being waved through as an IP.
 *
 * @param {string} host
 * @returns {boolean}
 */
function isIPLiteral (host) {
  return host[0] === '[' && host[host.length - 1] === ']'
}

/**
 * @param {RegExpMatchArray} matches
 * @returns {boolean}
 */
function hasMalformedComponentPercentEncoding (matches) {
  // Bracketed IP literals use a raw "%" as the zone separator for historical
  // compatibility. Their parsing is intentionally left to normalizeIPv6.
  const host = matches[4]
  return hasMalformedPercentEncoding(matches[3]) ||
    (host !== undefined && !isIPLiteral(host) && hasMalformedPercentEncoding(host)) ||
    hasMalformedPercentEncoding(matches[6]) ||
    hasMalformedPercentEncoding(matches[7]) ||
    hasMalformedPercentEncoding(matches[8])
}

/**
 * @param {import('./types/index').URIComponent} parsed
 * @param {import('./types/index').Options} options
 * @param {{ domainHost?: boolean, unicodeSupport?: boolean }|undefined} schemeHandler
 * @param {boolean} isIP
 * @returns {boolean} whether host conversion failed
 */
function canonicalizeHost (parsed, options, schemeHandler, isIP) {
  if (hasForbiddenDomainHost(parsed, options, schemeHandler, isIP)) {
    parsed.error = parsed.error || MALFORMED_HOST_ERROR
    return true
  }

  if (
    !options.unicodeSupport &&
    (!schemeHandler || !schemeHandler.unicodeSupport) &&
    parsed.host &&
    !isIPLiteral(parsed.host) &&
    (options.domainHost || (schemeHandler && schemeHandler.domainHost)) &&
    isIP === false &&
    nonSimpleDomain(parsed.host)
  ) {
    let url
    try {
      url = new URL('http://' + parsed.host)
    } catch (e) {
      parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e
      return true
    }
    // The WHATWG parser must have read the whole input as a host. Anything
    // else means it found a delimiter fast-uri did not, so its hostname would
    // describe a different authority.
    if (!isHostOnlyURL(url)) {
      parsed.error = parsed.error || MALFORMED_HOST_ERROR
      return true
    }
    parsed.host = url.hostname
  }
  return false
}

/**
 * Whether a domain host contains an ASCII character that RFC 3986 does not
 * allow in a reg-name (unreserved, sub-delims, or pct-encoded). Such a host is
 * rejected instead of being handed to the WHATWG URL parser, which would treat
 * "@" as a userinfo delimiter (silently dropping the data before it) and strip
 * TAB, LF, and CR. Non-ASCII characters remain allowed for IDNs.
 *
 * @param {import('./types/index').URIComponent} parsed
 * @param {import('./types/index').Options} options
 * @param {{ domainHost?: boolean }|undefined} schemeHandler
 * @param {boolean} isIP
 * @returns {boolean}
 */
function hasForbiddenDomainHost (parsed, options, schemeHandler, isIP) {
  return Boolean(
    parsed.host &&
    isIP === false &&
    !isIPLiteral(parsed.host) &&
    (options.domainHost || (schemeHandler && schemeHandler.domainHost)) &&
    FORBIDDEN_DOMAIN_HOST_CHARACTER.test(parsed.host)
  )
}

/**
 * @param {URL} url
 * @returns {boolean}
 */
function isHostOnlyURL (url) {
  return url.username === '' &&
    url.password === '' &&
    url.port === '' &&
    url.pathname === '/' &&
    url.search === '' &&
    url.hash === '' &&
    url.hostname !== ''
}

/**
 * @param {string} uri
 * @param {import('./types/index').Options} [opts]
 * @returns {{ parsed: import('./types/index').URIComponent, malformedAuthorityOrPort: boolean, malformedPercentEncoding: boolean, malformedSchemeSpecific: boolean, malformedHost: boolean, malformedScheme: boolean }}
 */
function parseWithStatus (uri, opts) {
  const options = Object.assign({}, opts)
  /** @type {import('./types/index').URIComponent} */
  const parsed = {
    scheme: undefined,
    userinfo: undefined,
    host: '',
    port: undefined,
    path: '',
    query: undefined,
    fragment: undefined
  }

  let malformedAuthorityOrPort = false
  let malformedPercentEncoding = false
  let malformedSchemeSpecific = false
  let malformedHost = false
  let malformedIPLiteral = false
  let malformedScheme = false

  let isIP = false
  if (options.reference === 'suffix') {
    if (options.scheme) {
      uri = options.scheme + ':' + uri
    } else {
      uri = '//' + uri
    }
  }

  // A literal backslash (U+005C) is not a valid RFC 3986 URI character and is
  // not an authority delimiter. Reject it in the authority rather than
  // rewriting it: normalizing "\" -> "/" (WHATWG error recovery) could silently
  // change the resource identified by an otherwise-invalid input, and lets "\"
  // act as a host delimiter here while Node's native URL parses a different
  // host (SSRF / redirect / origin-allowlist bypass). Percent-encoded %5C is
  // untouched and remains valid encoded data.
  const authorityMatch = uri.match(AUTHORITY_PREFIX)
  if (authorityMatch !== null && authorityMatch[1].indexOf('\\') !== -1) {
    parsed.error = 'URI authority must not contain a literal backslash.'
    malformedAuthorityOrPort = true
  }

  // Reject a malformed or whitespace-smuggled authority introducer. fast-uri
  // only recognizes a literal "//"; anything else in the leading separator run
  // (a backslash, or a "//" that appears only after removing the TAB/LF/CR that
  // Node strips) means the authority fast-uri parses differs from the one Node's
  // URL resolves. Reject rather than rewrite, mirroring the literal-backslash
  // guard above. Percent-encoded forms (%5C, %09) are untouched, valid data.
  const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION)
  if (introducerMatch !== null) {
    const region = introducerMatch[1]
    const normalizedRegion = region.replace(/[\t\n\r]/g, '')
    // Two or more leading separators introduce an authority.
    if (normalizedRegion.length >= 2) {
      if (normalizedRegion.slice(0, 2) !== '//') {
        parsed.error = parsed.error || 'URI authority must not contain a literal backslash.'
        malformedAuthorityOrPort = true
      } else if (region.length !== normalizedRegion.length) {
        parsed.error = parsed.error || 'URI authority introducer must not contain whitespace.'
        malformedAuthorityOrPort = true
      }
    }
  }

  const matches = uri.match(URI_PARSE)

  if (matches) {
    // store each component
    parsed.scheme = matches[1]
    parsed.userinfo = matches[3]
    parsed.host = matches[4]
    parsed.port = parseInt(matches[5], 10)
    parsed.path = matches[6] || ''
    parsed.query = matches[7]
    parsed.fragment = matches[8]

    if (parsed.scheme !== undefined) {
      if (VALID_SCHEME.test(parsed.scheme)) {
        parsed.scheme = parsed.scheme.toLowerCase()
      } else {
        parsed.error = parsed.error || MALFORMED_SCHEME_ERROR
        malformedScheme = true
      }
    }

    malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches)
    if (malformedPercentEncoding) {
      parsed.error = parsed.error || 'URI contains malformed percent-encoding.'
    }

    // fix port number
    if (isNaN(parsed.port)) {
      parsed.port = matches[5]
    }

    const parseError = getParseError(parsed, matches)
    if (parseError !== undefined) {
      parsed.error = parsed.error || parseError
      malformedAuthorityOrPort = true
    }

    if (parsed.host) {
      const ipv4result = isIPv4(parsed.host)
      if (ipv4result === false) {
        const bracketedIPLiteral = isIPLiteral(parsed.host)
        const hasIPLiteralBracket = parsed.host.indexOf('[') !== -1 || parsed.host.indexOf(']') !== -1
        const ipv6result = normalizeIPv6(parsed.host)
        isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true
        malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true)
        parsed.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase()

        if (malformedIPLiteral) {
          parsed.error = parsed.error || MALFORMED_HOST_ERROR
          malformedAuthorityOrPort = true
        }
      } else {
        isIP = true
      }
    }
    if (parsed.scheme === undefined && parsed.userinfo === undefined && parsed.host === undefined && parsed.port === undefined && parsed.query === undefined && !parsed.path) {
      parsed.reference = 'same-document'
    } else if (parsed.scheme === undefined) {
      parsed.reference = 'relative'
    } else if (parsed.fragment === undefined) {
      parsed.reference = 'absolute'
    } else {
      parsed.reference = 'uri'
    }

    // check for reference errors
    if (options.reference && options.reference !== 'suffix' && options.reference !== parsed.reference) {
      parsed.error = parsed.error || 'URI is not a ' + options.reference + ' reference.'
    }

    // find scheme handler
    const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme)

    // convert Unicode IDN -> ASCII IDN when the effective scheme uses domain hosts
    if (!malformedIPLiteral) {
      malformedHost = canonicalizeHost(parsed, options, schemeHandler, isIP)
    }

    if (uri.indexOf('%') !== -1 && parsed.host !== undefined && !malformedIPLiteral) {
      let host = isIP ? parsed.host : normalizePercentEncoding(parsed.host, true)
      if (!isIP) {
        // Fold reg-name case after decoding unreserved octets. The second
        // pass only restores uppercase hex in escapes that remain encoded.
        host = normalizePercentEncoding(host.toLowerCase())
      }
      // Resolution parses both inputs with the internal `null` scheme before
      // the effective scheme is known. Keep raw host delimiters for that step
      // so resolve() can reject them for domain-host schemes; the resolved
      // authority is encoded when it is serialized.
      parsed.host = isIP || options.scheme !== 'null' ? reescapeHostDelimiters(host, isIP) : host
    }

    if (!schemeHandler || (schemeHandler && !schemeHandler.skipNormalize)) {
      if (parsed.path) {
        parsed.path = normalizePathEncoding(parsed.path)
      }
      if (parsed.query) {
        parsed.query = normalizeQueryFragmentEncoding(parsed.query)
      }
      if (parsed.fragment) {
        parsed.fragment = normalizeQueryFragmentEncoding(parsed.fragment)
      }
    }

    // perform scheme specific parsing
    if (schemeHandler && schemeHandler.parse) {
      schemeHandler.parse(parsed, options)
      if (schemeHandler === SCHEMES.urn && parsed.nid === undefined) {
        malformedSchemeSpecific = true
      }
    }
  } else {
    parsed.error = parsed.error || 'URI can not be parsed.'
  }
  return { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme }
}

/**
 * @param {string} uri
 * @param {import('./types/index').Options} [opts]
 * @returns
 */
function parse (uri, opts) {
  return parseWithStatus(uri, opts).parsed
}

/**
 * @param {string} uri
 * @param {import('./types/index').Options} [opts]
 * @returns {string}
 */
function normalizeString (uri, opts) {
  return normalizeStringWithStatus(uri, opts).normalized
}

/**
 * @param {string} uri
 * @param {import('./types/index').Options} [opts]
 * @returns {{ normalized: string, malformedAuthorityOrPort: boolean, malformedPercentEncoding: boolean, malformedSchemeSpecific: boolean, malformedHost: boolean, malformedScheme: boolean }}
 */
function normalizeStringWithStatus (uri, opts) {
  const { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts)
  return {
    normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed, opts),
    malformedAuthorityOrPort,
    malformedPercentEncoding,
    malformedSchemeSpecific,
    malformedHost,
    malformedScheme
  }
}

/**
 * @param {import ('./types/index').URIComponent|string} uri
 * @param {import('./types/index').Options} [opts]
 * @returns {string|undefined}
 */
function normalizeComparableURI (uri, opts) {
  if (typeof uri !== 'string' && typeof uri !== 'object') {
    return undefined
  }

  let value
  try {
    value = typeof uri === 'string' ? uri : serialize(uri, opts)
  } catch {
    return undefined
  }
  const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts)
  return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? undefined : normalized
}

const fastUri = {
  SCHEMES,
  normalize,
  resolve,
  resolveComponent,
  equal,
  serialize,
  parse
}

module.exports = fastUri
module.exports["default"] = fastUri
module.exports.fastUri = fastUri


/***/ }),

/***/ 5300:
/***/ ((module, __unused_webpack_exports, __nccwpck_require__) => {



const { isUUID } = __nccwpck_require__(5077)
const URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu

const supportedSchemeNames = /** @type {const} */ (['http', 'https', 'ws',
  'wss', 'urn', 'urn:uuid'])

/** @typedef {supportedSchemeNames[number]} SchemeName */

/**
 * @param {string} name
 * @returns {name is SchemeName}
 */
function isValidSchemeName (name) {
  return supportedSchemeNames.indexOf(/** @type {*} */ (name)) !== -1
}

/**
 * @callback SchemeFn
 * @param {import('../types/index').URIComponent} component
 * @param {import('../types/index').Options} options
 * @returns {import('../types/index').URIComponent}
 */

/**
 * @typedef {Object} SchemeHandler
 * @property {SchemeName} scheme - The scheme name.
 * @property {boolean} [domainHost] - Indicates if the scheme supports domain hosts.
 * @property {SchemeFn} parse - Function to parse the URI component for this scheme.
 * @property {SchemeFn} serialize - Function to serialize the URI component for this scheme.
 * @property {boolean} [skipNormalize] - Indicates if normalization should be skipped for this scheme.
 * @property {boolean} [absolutePath] - Indicates if the scheme uses absolute paths.
 * @property {boolean} [unicodeSupport] - Indicates if the scheme supports Unicode.
 */

/**
 * @param {import('../types/index').URIComponent} wsComponent
 * @returns {boolean}
 */
function wsIsSecure (wsComponent) {
  if (wsComponent.secure === true) {
    return true
  } else if (wsComponent.secure === false) {
    return false
  } else if (wsComponent.scheme) {
    return (
      wsComponent.scheme.length === 3 &&
      (wsComponent.scheme[0] === 'w' || wsComponent.scheme[0] === 'W') &&
      (wsComponent.scheme[1] === 's' || wsComponent.scheme[1] === 'S') &&
      (wsComponent.scheme[2] === 's' || wsComponent.scheme[2] === 'S')
    )
  } else {
    return false
  }
}

/** @type {SchemeFn} */
function httpParse (component) {
  if (!component.host) {
    component.error = component.error || 'HTTP URIs must have a host.'
  }

  return component
}

/** @type {SchemeFn} */
function httpSerialize (component) {
  const secure = String(component.scheme).toLowerCase() === 'https'

  // normalize the default port
  if (component.port === (secure ? 443 : 80) || component.port === '') {
    component.port = undefined
  }

  // normalize the empty path
  if (!component.path) {
    component.path = '/'
  }

  // NOTE: We do not parse query strings for HTTP URIs
  // as WWW Form Url Encoded query strings are part of the HTML4+ spec,
  // and not the HTTP spec.

  return component
}

/** @type {SchemeFn} */
function wsParse (wsComponent) {
// indicate if the secure flag is set
  wsComponent.secure = wsIsSecure(wsComponent)

  // construct resouce name
  wsComponent.resourceName = (wsComponent.path || '/') + (wsComponent.query ? '?' + wsComponent.query : '')
  wsComponent.path = undefined
  wsComponent.query = undefined

  return wsComponent
}

/** @type {SchemeFn} */
function wsSerialize (wsComponent) {
// normalize the default port
  if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === '') {
    wsComponent.port = undefined
  }

  // ensure scheme matches secure flag
  if (typeof wsComponent.secure === 'boolean') {
    wsComponent.scheme = (wsComponent.secure ? 'wss' : 'ws')
    wsComponent.secure = undefined
  }

  // reconstruct path from resource name
  if (wsComponent.resourceName) {
    const queryIndex = wsComponent.resourceName.indexOf('?')
    const path = queryIndex === -1
      ? wsComponent.resourceName
      : wsComponent.resourceName.slice(0, queryIndex)
    wsComponent.path = (path && path !== '/' ? path : undefined)
    wsComponent.query = queryIndex === -1
      ? undefined
      : wsComponent.resourceName.slice(queryIndex + 1)
    wsComponent.resourceName = undefined
  }

  // forbid fragment component
  wsComponent.fragment = undefined

  return wsComponent
}

/** @type {SchemeFn} */
function urnParse (urnComponent, options) {
  if (!urnComponent.path) {
    urnComponent.error = 'URN can not be parsed'
    return urnComponent
  }
  const matches = urnComponent.path.match(URN_REG)
  if (matches && matches[0] === urnComponent.path) {
    const scheme = options.scheme || urnComponent.scheme || 'urn'
    urnComponent.nid = matches[1].toLowerCase()
    urnComponent.nss = matches[2]
    const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`
    const schemeHandler = getSchemeHandler(urnScheme)
    urnComponent.path = undefined

    if (schemeHandler) {
      urnComponent = schemeHandler.parse(urnComponent, options)
    }
  } else {
    urnComponent.error = urnComponent.error || 'URN can not be parsed.'
  }

  return urnComponent
}

/** @type {SchemeFn} */
function urnSerialize (urnComponent, options) {
  if (urnComponent.nid === undefined) {
    throw new Error('URN without nid cannot be serialized')
  }
  const scheme = options.scheme || urnComponent.scheme || 'urn'
  const nid = urnComponent.nid.toLowerCase()
  const urnScheme = `${scheme}:${options.nid || nid}`
  const schemeHandler = getSchemeHandler(urnScheme)

  if (schemeHandler) {
    urnComponent = schemeHandler.serialize(urnComponent, options)
  }

  const uriComponent = urnComponent
  const nss = urnComponent.nss
  uriComponent.path = `${nid || options.nid}:${nss}`

  options.skipEscape = true
  return uriComponent
}

/** @type {SchemeFn} */
function urnuuidParse (urnComponent, options) {
  const uuidComponent = urnComponent
  uuidComponent.uuid = uuidComponent.nss
  uuidComponent.nss = undefined

  if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
    uuidComponent.error = uuidComponent.error || 'UUID is not valid.'
  }

  return uuidComponent
}

/** @type {SchemeFn} */
function urnuuidSerialize (uuidComponent) {
  const urnComponent = uuidComponent
  // normalize UUID
  urnComponent.nss = (uuidComponent.uuid || '').toLowerCase()
  return urnComponent
}

const http = /** @type {SchemeHandler} */ ({
  scheme: 'http',
  domainHost: true,
  parse: httpParse,
  serialize: httpSerialize
})

const https = /** @type {SchemeHandler} */ ({
  scheme: 'https',
  domainHost: http.domainHost,
  parse: httpParse,
  serialize: httpSerialize
})

const ws = /** @type {SchemeHandler} */ ({
  scheme: 'ws',
  domainHost: true,
  parse: wsParse,
  serialize: wsSerialize
})

const wss = /** @type {SchemeHandler} */ ({
  scheme: 'wss',
  domainHost: ws.domainHost,
  parse: ws.parse,
  serialize: ws.serialize
})

const urn = /** @type {SchemeHandler} */ ({
  scheme: 'urn',
  parse: urnParse,
  serialize: urnSerialize,
  skipNormalize: true
})

const urnuuid = /** @type {SchemeHandler} */ ({
  scheme: 'urn:uuid',
  parse: urnuuidParse,
  serialize: urnuuidSerialize,
  skipNormalize: true
})

const SCHEMES = /** @type {Record<SchemeName, SchemeHandler>} */ ({
  http,
  https,
  ws,
  wss,
  urn,
  'urn:uuid': urnuuid
})

Object.setPrototypeOf(SCHEMES, null)

/**
 * @param {string|undefined} scheme
 * @returns {SchemeHandler|undefined}
 */
function getSchemeHandler (scheme) {
  return (
    scheme && (
      SCHEMES[/** @type {SchemeName} */ (scheme)] ||
      SCHEMES[/** @type {SchemeName} */(scheme.toLowerCase())])
  ) ||
    undefined
}

module.exports = {
  wsIsSecure,
  SCHEMES,
  isValidSchemeName,
  getSchemeHandler,
}


/***/ }),

/***/ 5077:
/***/ ((module) => {



/** @type {(value: string) => boolean} */
const isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu)

/** @type {(value: string) => boolean} */
const isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u)

/** @type {(value: string) => boolean} */
const isPort = RegExp.prototype.test.bind(/^\d*$/u)

/** @type {(value: string) => boolean} */
const isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu)

/** @type {(value: string) => boolean} */
const isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu)

/** @type {(value: string) => boolean} */
const isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u)

/** @type {(value: string) => boolean} */
const isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u)

/** @type {(value: string) => boolean} */
const isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u)

const BYTE_HEX = new Array(256)
{
  const HEX_DIGITS = '0123456789ABCDEF'
  for (let i = 0; i < 256; i++) {
    BYTE_HEX[i] = '%' + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 0xF]
  }
}
function percentEncodeNonAscii (cp) {
  if (cp < 0x800) {
    return BYTE_HEX[0xC0 | (cp >> 6)] +
           BYTE_HEX[0x80 | (cp & 0x3F)]
  }
  if (cp < 0x10000) {
    return BYTE_HEX[0xE0 | (cp >> 12)] +
           BYTE_HEX[0x80 | ((cp >> 6) & 0x3F)] +
           BYTE_HEX[0x80 | (cp & 0x3F)]
  }
  return BYTE_HEX[0xF0 | (cp >> 18)] +
         BYTE_HEX[0x80 | ((cp >> 12) & 0x3F)] +
         BYTE_HEX[0x80 | ((cp >> 6) & 0x3F)] +
         BYTE_HEX[0x80 | (cp & 0x3F)]
}

/**
 * @param {Array<string>} input
 * @returns {string}
 */
function stringArrayToHexStripped (input) {
  let acc = ''
  let code = 0
  let i = 0

  for (i = 0; i < input.length; i++) {
    code = input[i].charCodeAt(0)
    if (code === 48) {
      continue
    }
    if (!((code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102))) {
      return ''
    }
    acc += input[i]
    break
  }

  for (i += 1; i < input.length; i++) {
    code = input[i].charCodeAt(0)
    if (!((code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102))) {
      return ''
    }
    acc += input[i]
  }
  return acc
}

/** @type {(value: string) => boolean} */
const isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/)

/** @type {(value: string) => boolean} */
const isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/)

/** @type {(value: string) => boolean} */
const isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/)

/**
 * @param {string} value
 * @returns {boolean}
 */
const nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u)

/**
 * @param {string} zone
 * @returns {boolean}
 */
function isZoneIdentifier (zone) {
  if (zone.length === 0) return false

  for (let i = 0; i < zone.length; i++) {
    if (isZoneCharacter(zone[i])) continue
    if (zone[i] === '%' && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
      i += 2
      continue
    }
    return false
  }

  return true
}

/**
 * Compresses the longest run of zero hextets to "::" per RFC 5952. A run of a
 * single zero hextet is left uncompressed. On ties the leftmost run wins.
 *
 * @param {string[]} hextets
 * @returns {string}
 */
function compressIPv6ZeroRun (hextets) {
  let bestStart = -1
  let bestLength = 0
  let runStart = -1
  let runLength = 0
  for (let i = 0; i < hextets.length; i++) {
    if (hextets[i] === '0') {
      if (runStart === -1) runStart = i
      runLength++
      if (runLength > bestLength) {
        bestLength = runLength
        bestStart = runStart
      }
    } else {
      runStart = -1
      runLength = 0
    }
  }

  if (bestLength < 2) return hextets.join(':')

  const head = hextets.slice(0, bestStart).join(':')
  const tail = hextets.slice(bestStart + bestLength).join(':')
  return head + '::' + tail
}

/**
 * Validates an IPv6 address against the alternatives in RFC 3986 section
 * 3.2.2 and returns the same address with leading hextet zeroes removed.
 * An embedded IPv4 address counts as two hextets and is only valid at the end.
 *
 * @param {string} input
 * @returns {string|undefined}
 */
function normalizeIPv6Address (input) {
  const compression = input.indexOf('::')
  if (compression !== -1 && input.indexOf('::', compression + 1) !== -1) return undefined

  const left = compression === -1 ? input.split(':') : input.slice(0, compression).split(':')
  const right = compression === -1 ? [] : input.slice(compression + 2).split(':')
  if (compression !== -1) {
    if (left.length === 1 && left[0] === '') left.length = 0
    if (right.length === 1 && right[0] === '') right.length = 0
  }

  const parts = left.concat(right)
  let hextetCount = 0
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part === '') return undefined

    if (part.indexOf('.') !== -1) {
      if (i !== parts.length - 1 || (compression !== -1 && right.length === 0) || !isIPv4(part)) return undefined
      hextetCount += 2
      continue
    }

    if (!isHextet(part)) return undefined
    parts[i] = parseInt(part, 16).toString(16)
    hextetCount++
  }

  if (compression === -1) {
    if (hextetCount !== 8) return undefined
    return compressIPv6ZeroRun(parts)
  }
  if (hextetCount >= 8) return undefined

  // expand "::" then re-compress the longest run for a canonical result
  const expanded = parts.slice(0, left.length)
  for (let i = hextetCount; i < 8; i++) expanded.push('0')
  for (let i = left.length; i < parts.length; i++) expanded.push(parts[i])
  return compressIPv6ZeroRun(expanded)
}

/**
 * @typedef {Object} NormalizeIPv6Result
 * @property {string} host - The normalized host.
 * @property {string} [escapedHost] - The escaped host.
 * @property {boolean} isIPV6 - Indicates if the host is an IPv6 address.
 * @property {boolean} [isIPVFuture] - Indicates if the host is an IPvFuture literal.
 * @property {boolean} [error] - Indicates if a bracketed IP literal is malformed.
 */

/**
 * Validates and normalizes a bracketed IP literal. Raw zone separators remain
 * accepted for backwards compatibility, while encoded separators and zone
 * contents follow RFC 6874.
 *
 * @param {string} host
 * @returns {NormalizeIPv6Result}
 */
function normalizeIPv6 (host) {
  const bracketed = host[0] === '[' && host[host.length - 1] === ']'
  const hasBracket = host[0] === '[' || host[host.length - 1] === ']'
  if (hasBracket && !bracketed) return { host, isIPV6: false, error: true }

  let input = bracketed ? host.slice(1, -1) : host
  if (bracketed && isIPvFuture(input)) {
    input = input.toLowerCase()
    return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true }
  }

  if (findToken(input, ':') < 2) {
    return { host, isIPV6: false, error: bracketed }
  }

  let zoneIdentifier = ''
  const zoneSeparator = input.indexOf('%')
  if (zoneSeparator !== -1) {
    const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === '%25' ? 3 : 1
    zoneIdentifier = input.slice(zoneSeparator + separatorLength)
    if (!isZoneIdentifier(zoneIdentifier)) return { host, isIPV6: false, error: true }
    input = input.slice(0, zoneSeparator)
  }

  const address = normalizeIPv6Address(input)
  if (address === undefined) return { host, isIPV6: false, error: true }

  return {
    host: address + (zoneIdentifier ? '%' + zoneIdentifier : ''),
    escapedHost: address + (zoneIdentifier ? '%25' + zoneIdentifier : ''),
    isIPV6: true
  }
}

/**
 * @param {string} str
 * @param {string} token
 * @returns {number}
 */
function findToken (str, token) {
  let ind = 0
  for (let i = 0; i < str.length; i++) {
    if (str[i] === token) ind++
  }
  return ind
}

/**
 * @param {string} path
 * @returns {string}
 *
 * @see https://datatracker.ietf.org/doc/html/rfc3986#section-5.2.4
 */
function removeDotSegments (path) {
  let input = path
  const output = []
  let nextSlash = -1
  let len = 0

  // eslint-disable-next-line no-cond-assign
  while (len = input.length) {
    if (len === 1) {
      if (input === '.') {
        break
      } else if (input === '/') {
        output.push('/')
        break
      } else {
        output.push(input)
        break
      }
    } else if (len === 2) {
      if (input[0] === '.') {
        if (input[1] === '.') {
          break
        } else if (input[1] === '/') {
          input = input.slice(2)
          continue
        }
      } else if (input[0] === '/') {
        if (input[1] === '.' || input[1] === '/') {
          output.push('/')
          break
        }
      }
    } else if (len === 3) {
      if (input === '/..') {
        if (output.length !== 0) {
          output.pop()
        }
        output.push('/')
        break
      }
    }
    if (input[0] === '.') {
      if (input[1] === '.') {
        if (input[2] === '/') {
          input = input.slice(3)
          continue
        }
      } else if (input[1] === '/') {
        input = input.slice(2)
        continue
      }
    } else if (input[0] === '/') {
      if (input[1] === '.') {
        if (input[2] === '/') {
          input = input.slice(2)
          continue
        } else if (input[2] === '.') {
          if (input[3] === '/') {
            input = input.slice(3)
            if (output.length !== 0) {
              output.pop()
            }
            continue
          }
        }
      }
    }

    // Rule 2E: Move normal path segment to output
    if ((nextSlash = input.indexOf('/', 1)) === -1) {
      output.push(input)
      break
    } else {
      output.push(input.slice(0, nextSlash))
      input = input.slice(nextSlash)
    }
  }

  return output.join('')
}

/**
 * Removes dot segments from the path of a relative reference (a path that does
 * not start with "/") without changing what it resolves to against any base.
 * Unlike `removeDotSegments`, leading ".." segments that cannot be collapsed
 * are kept, the result never becomes root-relative, and a result that would be
 * empty or start with an empty segment is prefixed with "." (an empty path
 * means "same document" and a leading "//" would introduce an authority).
 *
 * @param {string} path
 * @returns {string}
 */
function removeDotSegmentsRelative (path) {
  if (path === '' || path[0] === '/') {
    return removeDotSegments(path)
  }

  const segments = path.split('/')
  const last = segments.length - 1
  /** @type {string[]} */
  const output = []
  let trailingDirectory = false

  for (let i = 0; i <= last; i++) {
    const segment = segments[i]
    if (segment === '.' || segment === '..') {
      if (segment === '..') {
        if (output.length !== 0 && output[output.length - 1] !== '..') {
          output.pop()
        } else {
          output.push('..')
        }
      }
      trailingDirectory = i === last
    } else {
      output.push(segment)
    }
  }

  if (trailingDirectory && output[output.length - 1] !== '..') {
    output.push('')
  }
  if (output.length === 0 || output[0] === '' || output[0].includes(':')) {
    // An empty path, a leading empty segment ("//"), or a first segment
    // containing ":" (which would be mistaken for a scheme, RFC 3986 section
    // 4.2) must stay behind a "." segment so the reference keeps its meaning.
    output.unshift('.')
  }

  return output.join('/')
}

/**
 * Re-escape RFC 3986 gen-delims that must not appear literally in the host.
 * After the URI regex parses, these characters cannot be literal in the host
 * field, so any that appear after decoding came from percent-encoding and
 * must be restored to prevent authority structure changes.
 *
 * @param {string} host
 * @param {boolean} isIP - true for IPv4/IPv6 hosts (skip colon re-escaping)
 * @returns {string}
 */
const HOST_DELIMS = { '@': '%40', '/': '%2F', '?': '%3F', '#': '%23', ':': '%3A' }
const HOST_DELIM_RE = /[@/?#:]/g
const HOST_DELIM_NO_COLON_RE = /[@/?#]/g

function reescapeHostDelimiters (host, isIP) {
  const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE
  re.lastIndex = 0
  return host.replace(re, (ch) => HOST_DELIMS[ch])
}

/**
 * Normalizes percent escapes and optionally decodes only unreserved ASCII bytes.
 * Reserved delimiters such as `%2F` stay escaped; `%2E` is unreserved.
 *
 * @param {string} input
 * @param {boolean} [decodeUnreserved=false]
 * @returns {string}
 */
function normalizePercentEncoding (input, decodeUnreserved = false) {
  if (input.indexOf('%') === -1) {
    return input
  }

  let output = ''

  for (let i = 0; i < input.length; i++) {
    if (input[i] === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        const normalizedHex = hex.toUpperCase()
        const decoded = String.fromCharCode(parseInt(normalizedHex, 16))

        if (decodeUnreserved && isUnreserved(decoded)) {
          output += decoded
        } else {
          output += '%' + normalizedHex
        }

        i += 2
        continue
      }
    }

    output += input[i]
  }

  return output
}

/**
 * Normalizes path data without turning reserved escapes into live path syntax.
 * Valid escapes are uppercased, raw unsafe characters are escaped, and only
 * unreserved bytes that are not `.` are decoded.
 *
 * @param {string} input
 * @returns {string}
 */
function normalizePathEncoding (input) {
  let output = ''

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        const normalizedHex = hex.toUpperCase()
        const decoded = String.fromCharCode(parseInt(normalizedHex, 16))

        if (decoded !== '.' && isUnreserved(decoded)) {
          output += decoded
        } else {
          output += '%' + normalizedHex
        }

        i += 2
        continue
      }
    }

    if (isPathCharacter(ch)) {
      output += ch
    } else {
      const code = input.charCodeAt(i)
      if (code < 0x80) {
        output += isEscapeSafe(code) ? ch : BYTE_HEX[code]
      } else if (code < 0xD800 || code > 0xDFFF) {
        output += percentEncodeNonAscii(code)
      } else if (code <= 0xDBFF && i + 1 < input.length) {
        const low = input.charCodeAt(i + 1)
        if (low >= 0xDC00 && low <= 0xDFFF) {
          output += percentEncodeNonAscii(0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00))
          i++
        } else {
          output += percentEncodeNonAscii(0xFFFD)
        }
      } else {
        output += percentEncodeNonAscii(0xFFFD)
      }
    }
  }

  return output
}

/**
 * Serializes a path without rewriting reserved data. Raw RFC 3986 path
 * characters remain literal, valid escapes are preserved and uppercased, and
 * everything else is UTF-8 percent-encoded. In a path-noscheme, a colon in the
 * first segment must be escaped so the result cannot be parsed as a scheme.
 *
 * @param {string} input
 * @param {boolean} [pathNoScheme=false]
 * @returns {string}
 */
function serializePathEncoding (input, pathNoScheme = false) {
  let output = ''
  let firstSegment = pathNoScheme && input[0] !== '/'

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        output += '%' + hex.toUpperCase()
        i += 2
        continue
      }
    }

    if (ch === '/') {
      firstSegment = false
    }

    if (isPathCharacter(ch) && (ch !== ':' || !firstSegment)) {
      output += ch
    } else {
      const code = input.charCodeAt(i)
      if (code < 0x80) {
        output += BYTE_HEX[code]
      } else if (code < 0xD800 || code > 0xDFFF) {
        output += percentEncodeNonAscii(code)
      } else if (code <= 0xDBFF && i + 1 < input.length) {
        const low = input.charCodeAt(i + 1)
        if (low >= 0xDC00 && low <= 0xDFFF) {
          output += percentEncodeNonAscii(0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00))
          i++
        } else {
          output += percentEncodeNonAscii(0xFFFD)
        }
      } else {
        output += percentEncodeNonAscii(0xFFFD)
      }
    }
  }

  return output
}

/**
 * Percent-encodes a URI component using its RFC 3986 literal character set.
 * Existing valid escapes are preserved and normalized to uppercase hex.
 *
 * @param {string} input
 * @param {(value: string) => boolean} isAllowed
 * @returns {string}
 */
function encodeComponent (input, isAllowed) {
  let output = ''

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        output += '%' + hex.toUpperCase()
        i += 2
        continue
      }
    }

    if (isAllowed(ch)) {
      output += ch
    } else {
      const code = input.charCodeAt(i)
      if (code < 0x80) {
        output += BYTE_HEX[code]
      } else if (code < 0xD800 || code > 0xDFFF) {
        output += percentEncodeNonAscii(code)
      } else if (code <= 0xDBFF && i + 1 < input.length) {
        const low = input.charCodeAt(i + 1)
        if (low >= 0xDC00 && low <= 0xDFFF) {
          output += percentEncodeNonAscii(0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00))
          i++
        } else {
          output += percentEncodeNonAscii(0xFFFD)
        }
      } else {
        output += percentEncodeNonAscii(0xFFFD)
      }
    }
  }

  return output
}

/**
 * Encodes userinfo while preserving its RFC 3986 §3.2.1 literal characters.
 * In particular, authority delimiters such as `@`, `/`, `?`, and `#` are data.
 *
 * @param {string} input
 * @returns {string}
 */
function encodeUserinfo (input) {
  return encodeComponent(input, isUserinfoCharacter)
}

/**
 * Encodes query data using the RFC 3986 §3.4 grammar. A literal `#` must be
 * escaped because it would otherwise begin the fragment component.
 *
 * @param {string} input
 * @returns {string}
 */
function encodeQuery (input) {
  return encodeComponent(input, isQueryFragmentCharacter)
}

/**
 * Encodes fragment data using the RFC 3986 §3.5 grammar.
 *
 * @param {string} input
 * @returns {string}
 */
function encodeFragment (input) {
  return encodeComponent(input, isQueryFragmentCharacter)
}

function isEscapeSafe (cp) {
  return (
    (cp >= 0x30 && cp <= 0x39) ||
    (cp >= 0x41 && cp <= 0x5A) ||
    (cp >= 0x61 && cp <= 0x7A) ||
    cp === 0x2A || cp === 0x2B || cp === 0x2D || cp === 0x2E ||
    cp === 0x2F || cp === 0x40 || cp === 0x5F
  )
}

/**
 * Normalizes the percent-encoding of a query or fragment component.
 *
 * Like `normalizePathEncoding`, but uses the query/fragment character set
 * (which additionally allows `?`) and decodes `.` since it has no dot-segment
 * meaning outside of a path.
 *
 * @param {string} input
 * @returns {string}
 */
function normalizeQueryFragmentEncoding (input) {
  let output = ''

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        const normalizedHex = hex.toUpperCase()
        const decoded = String.fromCharCode(parseInt(normalizedHex, 16))

        if (isUnreserved(decoded)) {
          output += decoded
        } else {
          output += '%' + normalizedHex
        }

        i += 2
        continue
      }
    }

    if (isQueryFragmentCharacter(ch)) {
      output += ch
    } else {
      const code = input.charCodeAt(i)
      if (code < 0x80) {
        output += isEscapeSafe(code) ? ch : BYTE_HEX[code]
      } else if (code < 0xD800 || code > 0xDFFF) {
        output += percentEncodeNonAscii(code)
      } else if (code <= 0xDBFF && i + 1 < input.length) {
        const low = input.charCodeAt(i + 1)
        if (low >= 0xDC00 && low <= 0xDFFF) {
          output += percentEncodeNonAscii(0x10000 + ((code - 0xD800) << 10) + (low - 0xDC00))
          i++
        } else {
          output += percentEncodeNonAscii(0xFFFD)
        }
      } else {
        output += percentEncodeNonAscii(0xFFFD)
      }
    }
  }

  return output
}

/**
 * Escapes a component while preserving existing valid percent escapes.
 *
 * @param {string} input
 * @returns {string}
 */
function escapePreservingEscapes (input) {
  let output = ''

  for (let i = 0; i < input.length; i++) {
    if (input[i] === '%' && i + 2 < input.length) {
      const hex = input.slice(i + 1, i + 3)
      if (isHexPair(hex)) {
        output += '%' + hex.toUpperCase()
        i += 2
        continue
      }
    }

    output += escape(input[i])
  }

  return output
}

/**
 * @param {import('../types/index').URIComponent} component
 * @returns {string|undefined}
 */
function recomposeAuthority (component) {
  const uriTokens = []

  if (component.userinfo !== undefined) {
    uriTokens.push(encodeUserinfo(component.userinfo))
    uriTokens.push('@')
  }

  if (component.host !== undefined) {
    let host = component.host
    if (!isIPv4(host)) {
      let ipV6res = normalizeIPv6(host)
      if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
        // Decode only unreserved bytes, once. In particular, keep %25 encoded
        // so it cannot introduce a second escape during recomposition.
        host = normalizePercentEncoding(host, true)
        ipV6res = normalizeIPv6(host)
      }
      if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
        host = `[${ipV6res.escapedHost}]`
      } else {
        host = reescapeHostDelimiters(host, false)
      }
    }
    uriTokens.push(host)
  }

  if (typeof component.port === 'number' || typeof component.port === 'string') {
    const port = String(component.port)
    if (!isPort(port)) {
      throw new TypeError('URI port is malformed.')
    }
    uriTokens.push(':')
    uriTokens.push(port)
  }

  return uriTokens.length ? uriTokens.join('') : undefined
};

module.exports = {
  nonSimpleDomain,
  recomposeAuthority,
  reescapeHostDelimiters,
  normalizePercentEncoding,
  normalizePathEncoding,
  serializePathEncoding,
  normalizeQueryFragmentEncoding,
  encodeUserinfo,
  encodeQuery,
  encodeFragment,
  escapePreservingEscapes,
  removeDotSegments,
  removeDotSegmentsRelative,
  isIPv4,
  isUUID,
  normalizeIPv6,
  stringArrayToHexStripped
}


/***/ }),

/***/ 3837:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$id":"https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#","description":"Meta-schema for $data reference (JSON AnySchema extension proposal)","type":"object","required":["$data"],"properties":{"$data":{"type":"string","anyOf":[{"format":"relative-json-pointer"},{"format":"json-pointer"}]}},"additionalProperties":false}');

/***/ }),

/***/ 7216:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/applicator","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/applicator":true},"$dynamicAnchor":"meta","title":"Applicator vocabulary meta-schema","type":["object","boolean"],"properties":{"prefixItems":{"$ref":"#/$defs/schemaArray"},"items":{"$dynamicRef":"#meta"},"contains":{"$dynamicRef":"#meta"},"additionalProperties":{"$dynamicRef":"#meta"},"properties":{"type":"object","additionalProperties":{"$dynamicRef":"#meta"},"default":{}},"patternProperties":{"type":"object","additionalProperties":{"$dynamicRef":"#meta"},"propertyNames":{"format":"regex"},"default":{}},"dependentSchemas":{"type":"object","additionalProperties":{"$dynamicRef":"#meta"},"default":{}},"propertyNames":{"$dynamicRef":"#meta"},"if":{"$dynamicRef":"#meta"},"then":{"$dynamicRef":"#meta"},"else":{"$dynamicRef":"#meta"},"allOf":{"$ref":"#/$defs/schemaArray"},"anyOf":{"$ref":"#/$defs/schemaArray"},"oneOf":{"$ref":"#/$defs/schemaArray"},"not":{"$dynamicRef":"#meta"}},"$defs":{"schemaArray":{"type":"array","minItems":1,"items":{"$dynamicRef":"#meta"}}}}');

/***/ }),

/***/ 8226:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/content","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/content":true},"$dynamicAnchor":"meta","title":"Content vocabulary meta-schema","type":["object","boolean"],"properties":{"contentEncoding":{"type":"string"},"contentMediaType":{"type":"string"},"contentSchema":{"$dynamicRef":"#meta"}}}');

/***/ }),

/***/ 518:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/core","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/core":true},"$dynamicAnchor":"meta","title":"Core vocabulary meta-schema","type":["object","boolean"],"properties":{"$id":{"$ref":"#/$defs/uriReferenceString","$comment":"Non-empty fragments not allowed.","pattern":"^[^#]*#?$"},"$schema":{"$ref":"#/$defs/uriString"},"$ref":{"$ref":"#/$defs/uriReferenceString"},"$anchor":{"$ref":"#/$defs/anchorString"},"$dynamicRef":{"$ref":"#/$defs/uriReferenceString"},"$dynamicAnchor":{"$ref":"#/$defs/anchorString"},"$vocabulary":{"type":"object","propertyNames":{"$ref":"#/$defs/uriString"},"additionalProperties":{"type":"boolean"}},"$comment":{"type":"string"},"$defs":{"type":"object","additionalProperties":{"$dynamicRef":"#meta"}}},"$defs":{"anchorString":{"type":"string","pattern":"^[A-Za-z_][-A-Za-z0-9._]*$"},"uriString":{"type":"string","format":"uri"},"uriReferenceString":{"type":"string","format":"uri-reference"}}}');

/***/ }),

/***/ 4588:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/format-annotation","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/format-annotation":true},"$dynamicAnchor":"meta","title":"Format vocabulary meta-schema for annotation results","type":["object","boolean"],"properties":{"format":{"type":"string"}}}');

/***/ }),

/***/ 5707:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/meta-data","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/meta-data":true},"$dynamicAnchor":"meta","title":"Meta-data vocabulary meta-schema","type":["object","boolean"],"properties":{"title":{"type":"string"},"description":{"type":"string"},"default":true,"deprecated":{"type":"boolean","default":false},"readOnly":{"type":"boolean","default":false},"writeOnly":{"type":"boolean","default":false},"examples":{"type":"array","items":true}}}');

/***/ }),

/***/ 9547:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/unevaluated","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/unevaluated":true},"$dynamicAnchor":"meta","title":"Unevaluated applicator vocabulary meta-schema","type":["object","boolean"],"properties":{"unevaluatedItems":{"$dynamicRef":"#meta"},"unevaluatedProperties":{"$dynamicRef":"#meta"}}}');

/***/ }),

/***/ 7082:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/meta/validation","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/validation":true},"$dynamicAnchor":"meta","title":"Validation vocabulary meta-schema","type":["object","boolean"],"properties":{"type":{"anyOf":[{"$ref":"#/$defs/simpleTypes"},{"type":"array","items":{"$ref":"#/$defs/simpleTypes"},"minItems":1,"uniqueItems":true}]},"const":true,"enum":{"type":"array","items":true},"multipleOf":{"type":"number","exclusiveMinimum":0},"maximum":{"type":"number"},"exclusiveMaximum":{"type":"number"},"minimum":{"type":"number"},"exclusiveMinimum":{"type":"number"},"maxLength":{"$ref":"#/$defs/nonNegativeInteger"},"minLength":{"$ref":"#/$defs/nonNegativeIntegerDefault0"},"pattern":{"type":"string","format":"regex"},"maxItems":{"$ref":"#/$defs/nonNegativeInteger"},"minItems":{"$ref":"#/$defs/nonNegativeIntegerDefault0"},"uniqueItems":{"type":"boolean","default":false},"maxContains":{"$ref":"#/$defs/nonNegativeInteger"},"minContains":{"$ref":"#/$defs/nonNegativeInteger","default":1},"maxProperties":{"$ref":"#/$defs/nonNegativeInteger"},"minProperties":{"$ref":"#/$defs/nonNegativeIntegerDefault0"},"required":{"$ref":"#/$defs/stringArray"},"dependentRequired":{"type":"object","additionalProperties":{"$ref":"#/$defs/stringArray"}}},"$defs":{"nonNegativeInteger":{"type":"integer","minimum":0},"nonNegativeIntegerDefault0":{"$ref":"#/$defs/nonNegativeInteger","default":0},"simpleTypes":{"enum":["array","boolean","integer","null","number","object","string"]},"stringArray":{"type":"array","items":{"type":"string"},"uniqueItems":true,"default":[]}}}');

/***/ }),

/***/ 1678:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://json-schema.org/draft/2020-12/schema","$vocabulary":{"https://json-schema.org/draft/2020-12/vocab/core":true,"https://json-schema.org/draft/2020-12/vocab/applicator":true,"https://json-schema.org/draft/2020-12/vocab/unevaluated":true,"https://json-schema.org/draft/2020-12/vocab/validation":true,"https://json-schema.org/draft/2020-12/vocab/meta-data":true,"https://json-schema.org/draft/2020-12/vocab/format-annotation":true,"https://json-schema.org/draft/2020-12/vocab/content":true},"$dynamicAnchor":"meta","title":"Core and Validation specifications meta-schema","allOf":[{"$ref":"meta/core"},{"$ref":"meta/applicator"},{"$ref":"meta/unevaluated"},{"$ref":"meta/validation"},{"$ref":"meta/meta-data"},{"$ref":"meta/format-annotation"},{"$ref":"meta/content"}],"type":["object","boolean"],"$comment":"This meta-schema also defines keywords that have appeared in previous drafts in order to prevent incompatible extensions as they remain in common use.","properties":{"definitions":{"$comment":"\\"definitions\\" has been replaced by \\"$defs\\".","type":"object","additionalProperties":{"$dynamicRef":"#meta"},"deprecated":true,"default":{}},"dependencies":{"$comment":"\\"dependencies\\" has been split and replaced by \\"dependentSchemas\\" and \\"dependentRequired\\" in order to serve their differing semantics.","type":"object","additionalProperties":{"anyOf":[{"$dynamicRef":"#meta"},{"$ref":"meta/validation#/$defs/stringArray"}]},"deprecated":true,"default":{}},"$recursiveAnchor":{"$comment":"\\"$recursiveAnchor\\" has been replaced by \\"$dynamicAnchor\\".","$ref":"meta/core#/$defs/anchorString","deprecated":true},"$recursiveRef":{"$comment":"\\"$recursiveRef\\" has been replaced by \\"$dynamicRef\\".","$ref":"meta/core#/$defs/uriReferenceString","deprecated":true}}}');

/***/ }),

/***/ 2079:
/***/ ((module) => {

module.exports = /*#__PURE__*/JSON.parse('{"$schema":"http://json-schema.org/draft-07/schema#","$id":"http://json-schema.org/draft-07/schema#","title":"Core schema meta-schema","definitions":{"schemaArray":{"type":"array","minItems":1,"items":{"$ref":"#"}},"nonNegativeInteger":{"type":"integer","minimum":0},"nonNegativeIntegerDefault0":{"allOf":[{"$ref":"#/definitions/nonNegativeInteger"},{"default":0}]},"simpleTypes":{"enum":["array","boolean","integer","null","number","object","string"]},"stringArray":{"type":"array","items":{"type":"string"},"uniqueItems":true,"default":[]}},"type":["object","boolean"],"properties":{"$id":{"type":"string","format":"uri-reference"},"$schema":{"type":"string","format":"uri"},"$ref":{"type":"string","format":"uri-reference"},"$comment":{"type":"string"},"title":{"type":"string"},"description":{"type":"string"},"default":true,"readOnly":{"type":"boolean","default":false},"examples":{"type":"array","items":true},"multipleOf":{"type":"number","exclusiveMinimum":0},"maximum":{"type":"number"},"exclusiveMaximum":{"type":"number"},"minimum":{"type":"number"},"exclusiveMinimum":{"type":"number"},"maxLength":{"$ref":"#/definitions/nonNegativeInteger"},"minLength":{"$ref":"#/definitions/nonNegativeIntegerDefault0"},"pattern":{"type":"string","format":"regex"},"additionalItems":{"$ref":"#"},"items":{"anyOf":[{"$ref":"#"},{"$ref":"#/definitions/schemaArray"}],"default":true},"maxItems":{"$ref":"#/definitions/nonNegativeInteger"},"minItems":{"$ref":"#/definitions/nonNegativeIntegerDefault0"},"uniqueItems":{"type":"boolean","default":false},"contains":{"$ref":"#"},"maxProperties":{"$ref":"#/definitions/nonNegativeInteger"},"minProperties":{"$ref":"#/definitions/nonNegativeIntegerDefault0"},"required":{"$ref":"#/definitions/stringArray"},"additionalProperties":{"$ref":"#"},"definitions":{"type":"object","additionalProperties":{"$ref":"#"},"default":{}},"properties":{"type":"object","additionalProperties":{"$ref":"#"},"default":{}},"patternProperties":{"type":"object","additionalProperties":{"$ref":"#"},"propertyNames":{"format":"regex"},"default":{}},"dependencies":{"type":"object","additionalProperties":{"anyOf":[{"$ref":"#"},{"$ref":"#/definitions/stringArray"}]}},"propertyNames":{"$ref":"#"},"const":true,"enum":{"type":"array","items":true,"minItems":1,"uniqueItems":true},"type":{"anyOf":[{"$ref":"#/definitions/simpleTypes"},{"type":"array","items":{"$ref":"#/definitions/simpleTypes"},"minItems":1,"uniqueItems":true}]},"format":{"type":"string"},"contentMediaType":{"type":"string"},"contentEncoding":{"type":"string"},"if":{"$ref":"#"},"then":{"$ref":"#"},"else":{"$ref":"#"},"allOf":{"$ref":"#/definitions/schemaArray"},"anyOf":{"$ref":"#/definitions/schemaArray"},"oneOf":{"$ref":"#/definitions/schemaArray"},"not":{"$ref":"#"}},"default":true}');

/***/ })

/******/ });
/************************************************************************/
/******/ // The module cache
/******/ var __webpack_module_cache__ = {};
/******/ 
/******/ // The require function
/******/ function __nccwpck_require__(moduleId) {
/******/ 	// Check if module is in cache
/******/ 	var cachedModule = __webpack_module_cache__[moduleId];
/******/ 	if (cachedModule !== undefined) {
/******/ 		return cachedModule.exports;
/******/ 	}
/******/ 	// Create a new module (and put it into the cache)
/******/ 	var module = __webpack_module_cache__[moduleId] = {
/******/ 		// no module.id needed
/******/ 		// no module.loaded needed
/******/ 		exports: {}
/******/ 	};
/******/ 
/******/ 	// Execute the module function
/******/ 	var threw = true;
/******/ 	try {
/******/ 		__webpack_modules__[moduleId](module, module.exports, __nccwpck_require__);
/******/ 		threw = false;
/******/ 	} finally {
/******/ 		if(threw) delete __webpack_module_cache__[moduleId];
/******/ 	}
/******/ 
/******/ 	// Return the exports of the module
/******/ 	return module.exports;
/******/ }
/******/ 
/******/ // expose the modules object (__webpack_modules__)
/******/ __nccwpck_require__.m = __webpack_modules__;
/******/ 
/************************************************************************/
/******/ /* webpack/runtime/asset-relocator-loader */
/******/ if (typeof __nccwpck_require__ !== 'undefined') __nccwpck_require__.ab = decodeURIComponent(new URL('.', import.meta.url).pathname).slice(import.meta.url.match(/^file:\/\/\/\w:/) ? 1 : 0, -1) + "/";
/******/ 
/******/ /* webpack/runtime/define property getters */
/******/ (() => {
/******/ 	// define getter functions for harmony exports
/******/ 	__nccwpck_require__.d = (exports, definition) => {
/******/ 		for(var key in definition) {
/******/ 			if(__nccwpck_require__.o(definition, key) && !__nccwpck_require__.o(exports, key)) {
/******/ 				Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 			}
/******/ 		}
/******/ 	};
/******/ })();
/******/ 
/******/ /* webpack/runtime/hasOwnProperty shorthand */
/******/ (() => {
/******/ 	__nccwpck_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ })();
/******/ 
/******/ /* webpack/runtime/publicPath */
/******/ (() => {
/******/ 	var scriptUrl;
/******/ 	if (typeof import.meta.url === "string") scriptUrl = import.meta.url
/******/ 	// When supporting browsers where an automatic publicPath is not supported you must specify an output.publicPath manually via configuration
/******/ 	// or pass an empty string ("") and set the __webpack_public_path__ variable from your code to use your own logic.
/******/ 	if (!scriptUrl) throw new Error("Automatic publicPath is not supported in this browser");
/******/ 	scriptUrl = scriptUrl.replace(/#.*$/, "").replace(/\?.*$/, "").replace(/\/[^\/]+$/, "/");
/******/ 	__nccwpck_require__.p = scriptUrl;
/******/ })();
/******/ 
/******/ /* webpack/runtime/import chunk loading */
/******/ (() => {
/******/ 	__nccwpck_require__.b = new URL("./", import.meta.url);
/******/ 	
/******/ 	// object to store loaded and loading chunks
/******/ 	// undefined = chunk not loaded, null = chunk preloaded/prefetched
/******/ 	// [resolve, Promise] = chunk loading, 0 = chunk loaded
/******/ 	var installedChunks = {
/******/ 		792: 0
/******/ 	};
/******/ 	
/******/ 	// no install chunk
/******/ 	
/******/ 	// no chunk on demand loading
/******/ 	
/******/ 	// no prefetching
/******/ 	
/******/ 	// no preloaded
/******/ 	
/******/ 	// no external install chunk
/******/ 	
/******/ 	// no on chunks loaded
/******/ })();
/******/ 
/************************************************************************/
var __webpack_exports__ = {};

// EXPORTS
__nccwpck_require__.d(__webpack_exports__, {
  i: () => (/* binding */ main)
});

;// CONCATENATED MODULE: external "node:fs"
const external_node_fs_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:fs");
;// CONCATENATED MODULE: external "node:process"
const external_node_process_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:process");
;// CONCATENATED MODULE: external "node:util"
const external_node_util_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:util");
;// CONCATENATED MODULE: external "node:path"
const external_node_path_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:path");
;// CONCATENATED MODULE: external "node:fs/promises"
const promises_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:fs/promises");
;// CONCATENATED MODULE: ./src/config/artifact-resolver.mjs
/**
 * Artifact Input resolver — #802 Phase 2b
 *
 * Resolution order (per artifact-input-contract.md):
 *   1. CLI arg     – path passed explicitly by the caller
 *   2. config      – artifacts.<id> in river.config.*
 *   3. cwd default – well-known filename in the working directory
 *
 * Pure module: no singleton state; fs is injectable.
 * Scope: resolve path + existence check only.
 * Content reading / skill injection / CLI parsing → Phase 3.
 */




// CWD default filenames (from artifact-input-contract.md)

/** @type {Readonly<Record<string, string>>} */
const CWD_DEFAULTS = Object.freeze({
  'pbi-input': 'pbi-input.md',
  plan: 'plan.md',
  todo: 'todo.md',
  'test-cases': 'test-cases.md',
  'review-self': 'review-self.md',
  'review-external': 'review-external.md',
  diff: 'diff.patch',
  junit: 'junit.xml',
  coverage: 'coverage.xml',
  lint: 'lint.json',
  typecheck: 'typecheck.txt',
  'findings-pool': 'findings-pool.json',
  'tdd-ledger': 'tdd-ledger.json',
});

/**
 * @typedef {'cli'|'config'|'cwd'} ArtifactSource
 * @typedef {object} ArtifactResolution
 * @property {string}              id
 * @property {string|null}         path
 * @property {ArtifactSource|null} source
 * @property {boolean}             exists
 * @property {boolean}             optional
 */

/**
 * Resolve a single artifact path using the three-tier order.
 *
 * Path base: CLI → cwd; config → configDir ?? cwd; cwd-default → cwd.
 *
 * @param {object} opts
 * @param {string} opts.id
 * @param {string|null} [opts.cliArg]
 * @param {string|{path:string,optional?:boolean}|null} [opts.configValue]
 * @param {string} [opts.configDir]
 * @param {string} [opts.cwd]
 * @param {Pick<import('node:fs/promises'),'access'>} [opts.fsImpl]
 * @returns {Promise<ArtifactResolution>}
 */
async function resolveArtifact({
  id,
  cliArg = null,
  configValue = null,
  configDir,
  cwd = process.cwd(),
  fsImpl = fs,
}) {
  // Tier 1: CLI arg
  if (cliArg != null && cliArg !== '') {
    const resolved = path.resolve(cwd, cliArg);
    const exists = await _fileExists(resolved, fsImpl);
    return { id, path: resolved, source: 'cli', exists, optional: false };
  }

  // Tier 2: config value
  if (configValue != null) {
    const base = configDir ?? cwd;
    const { rawPath, optional } = _normalizeConfigValue(configValue);
    if (rawPath) {
      const resolved = path.resolve(base, rawPath);
      const exists = await _fileExists(resolved, fsImpl);
      return { id, path: resolved, source: 'config', exists, optional: optional ?? false };
    }
  }

  // Tier 3: cwd default (only if the file exists)
  const defaultName = CWD_DEFAULTS[id];
  if (defaultName) {
    const resolved = path.resolve(cwd, defaultName);
    const exists = await _fileExists(resolved, fsImpl);
    if (exists) {
      return { id, path: resolved, source: 'cwd', exists: true, optional: true };
    }
  }

  // Not found
  return { id, path: null, source: null, exists: false, optional: true };
}

/**
 * Resolve all artifact IDs in parallel.
 *
 * The ID set is the union of the contract's known IDs (CWD_DEFAULTS) plus
 * any IDs explicitly named via cliArgs or configArtifacts. Explicitly
 * named IDs are never silently dropped — this keeps the resolver
 * consistent with the Phase 2a schema, which accepts unknown artifact
 * keys via `.catchall` so the contract can add IDs in a
 * backward-compatible minor bump. cwd-default lookup still only applies
 * to known IDs (CWD_DEFAULTS); an unknown ID resolves only if supplied
 * via CLI/config, otherwise it reports path:null/source:null.
 *
 * @param {object} [opts]
 * @param {Record<string,string>} [opts.cliArgs]
 * @param {Record<string,string|{path:string,optional?:boolean}>} [opts.configArtifacts]
 * @param {string} [opts.configDir]
 * @param {string} [opts.cwd]
 * @param {Pick<import('node:fs/promises'),'access'>} [opts.fsImpl]
 * @returns {Promise<Record<string, ArtifactResolution>>}
 */
async function resolveAllArtifacts({
  cliArgs = {},
  configArtifacts = {},
  configDir,
  cwd,
  fsImpl,
} = {}) {
  const ids = new Set([
    ...Object.keys(CWD_DEFAULTS),
    ...Object.keys(cliArgs),
    ...Object.keys(configArtifacts),
  ]);
  const entries = await Promise.all(
    [...ids].map((id) =>
      resolveArtifact({
        id,
        cliArg: cliArgs[id] ?? null,
        configValue: configArtifacts[id] ?? null,
        configDir,
        cwd,
        fsImpl,
      }).then((r) => [id, r])
    )
  );
  return Object.fromEntries(entries);
}

// Internal helpers

function _normalizeConfigValue(value) {
  if (typeof value === 'string') return { rawPath: value || null, optional: false };
  if (value && typeof value === 'object') {
    return { rawPath: value.path || null, optional: value.optional ?? false };
  }
  return { rawPath: null, optional: false };
}

async function _fileExists(filePath, fsImpl) {
  try {
    await fsImpl.access(filePath);
    return true;
  } catch {
    return false;
  }
}

;// CONCATENATED MODULE: external "node:crypto"
const external_node_crypto_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:crypto");
;// CONCATENATED MODULE: external "node:os"
const external_node_os_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:os");
// EXTERNAL MODULE: ./node_modules/ajv/dist/2020.js
var _2020 = __nccwpck_require__(2210);
// EXTERNAL MODULE: ./node_modules/ajv-formats/dist/index.js
var dist = __nccwpck_require__(2815);
;// CONCATENATED MODULE: external "fs"
const external_fs_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("fs");
;// CONCATENATED MODULE: external "path"
const external_path_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("path");
;// CONCATENATED MODULE: ./src/lib/feedback.mjs
// Feedback capture for the skill improvement loop (L1/L2 in
// docs/development/skill-improvement-loop-design.md).
//
// Entries are appended to .river/feedback/<YYYY-MM>.jsonl with a stable
// schema so the conversion table in
// skills/agent-skills/river-review/references/FEEDBACK_TO_FIXTURE.md (SSoT)
// can be executed mechanically by `npm run feedback:apply`.



// Taxonomy from references/FEEDBACK.md — keep in sync with the SSoT.
const feedback_FEEDBACK_TYPES = (/* unused pure expression or super */ null && ([
  'accepted',
  'false_positive',
  'missed_issue',
  'not_actionable',
  'duplicate',
  'accepted_risk',
  'unclear',
  // `out_of_scope`: finding is valid but out of the reviewed change's scope
  // (skip-scope). Added as an 8th disposition rather than a separate `decision`
  // axis so a finding keeps a single mutually-exclusive classification (see
  // FEEDBACK.md "Feedback types"). Maps to a "no repository change" scaffold.
  'out_of_scope',
]));

// Trigger conditions from references/IMPROVEMENT_LOOP.md.
const FEEDBACK_TRIGGERS = (/* unused pure expression or super */ null && ([
  'pr-comment',
  'self-review',
  'eval-regression',
  'retrospective',
  'fix-pr',
]));

class FeedbackError extends Error {
  constructor(message) {
    super(message);
    this.name = 'FeedbackError';
  }
}

/**
 * Build and validate a feedback entry.
 *
 * The `reviewer`, `model`, `reversedBy`, and `reviewRunId` fields are optional
 * and backward-compatible: when omitted they are not written to the entry at
 * all, so historical readers and existing JSONL keep their exact shape.
 *
 * @param {{
 *   feedbackType: string,
 *   skillId: string,
 *   trigger?: string,
 *   findingFingerprint?: string|null,
 *   evidence?: string|null,
 *   pr?: number|null,
 *   reviewer?: string|null,
 *   model?: string|null,
 *   reversedBy?: string|null,
 *   reviewRunId?: string|null,
 *   now?: Date,
 * }} input
 */
function buildFeedbackEntry({
  feedbackType,
  skillId,
  trigger = 'pr-comment',
  findingFingerprint = null,
  evidence = null,
  pr = null,
  reviewer = null,
  model = null,
  reversedBy = null,
  reviewRunId = null,
  now = new Date(),
}) {
  if (!feedback_FEEDBACK_TYPES.includes(feedbackType)) {
    throw new FeedbackError(
      `Invalid feedbackType "${feedbackType}". Expected one of: ${feedback_FEEDBACK_TYPES.join(', ')}.`
    );
  }
  if (!FEEDBACK_TRIGGERS.includes(trigger)) {
    throw new FeedbackError(
      `Invalid trigger "${trigger}". Expected one of: ${FEEDBACK_TRIGGERS.join(', ')}.`
    );
  }
  if (typeof skillId !== 'string' || !skillId.trim()) {
    throw new FeedbackError('skillId is required.');
  }
  if (findingFingerprint != null && !/^[0-9a-f]{16}$/.test(findingFingerprint)) {
    throw new FeedbackError('findingFingerprint must be 16 lowercase hex chars when provided.');
  }
  const reviewerId = normalizeOptionalString(reviewer, 'reviewer');
  const modelId = normalizeOptionalString(model, 'model');
  const reversedByRef = normalizeOptionalString(reversedBy, 'reversedBy');
  const reviewRunIdRef = normalizeOptionalString(reviewRunId, 'reviewRunId');
  const entry = {
    timestamp: now.toISOString(),
    trigger,
    feedbackType,
    skillId: skillId.trim(),
    findingFingerprint,
    evidence: evidence?.trim() || null,
    pr: Number.isInteger(pr) && pr > 0 ? pr : null,
  };
  // Optional fields are only attached when present so existing entries and
  // readers keep their exact shape (backward compatibility).
  if (reviewerId) entry.reviewer = reviewerId;
  if (modelId) entry.model = modelId;
  if (reversedByRef) entry.reversedBy = reversedByRef;
  // snake_case is deliberate and NOT a typo among the camelCase fields above:
  // `review_run_id` is the canonical key `deriveFeedbackReviewRunId`
  // (src/lib/shadow-aggregate.mjs, 契約2) resolves first, and the name
  // schemas/shadow-aggregate.schema.json requires. This is the ONLY producer of
  // that key, so `river evolve aggregate` can join feedback back to the saved
  // run it came from (#1673 / #1574 P1).
  //
  // Normalization: reuses this module's existing `normalizeOptionalString`
  // (trim only) rather than importing `nonEmptyNfcString` from
  // promotion-candidates.mjs, which already imports FEEDBACK_TYPES from here —
  // importing back would make src/lib/feedback.mjs cyclic. The join is
  // unaffected: BOTH sides are resolved at read time through
  // `deriveFeedbackReviewRunId` / `deriveReviewRunId`, which apply
  // `nonEmptyNfcString` symmetrically, so a producer-side NFC pass cannot
  // change the outcome. No third normalization is introduced here.
  if (reviewRunIdRef) entry.review_run_id = reviewRunIdRef;
  return entry;
}

/**
 * Normalize an optional free-form string field: null/empty → null (field is
 * omitted by the caller), non-empty → trimmed. A non-string, non-null value is
 * a programming error and is rejected.
 */
function normalizeOptionalString(value, fieldName) {
  if (value == null) return null;
  if (typeof value !== 'string') {
    throw new FeedbackError(`${fieldName} must be a string when provided.`);
  }
  return value.trim() || null;
}

function feedbackFilePath(repoRoot, timestamp) {
  const month = String(timestamp).slice(0, 7); // YYYY-MM
  return path.join(repoRoot, '.river', 'feedback', `${month}.jsonl`);
}

/**
 * Append one entry to the monthly JSONL file (creates directories as needed).
 *
 * @returns {Promise<string>} the file path written to
 */
async function appendFeedbackEntry(entry, { repoRoot }) {
  const filePath = feedbackFilePath(repoRoot, entry.timestamp);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.appendFile(filePath, JSON.stringify(entry) + '\n', 'utf8');
  return filePath;
}

/**
 * Read feedback entries. Invalid JSON lines are skipped with a warning so a
 * single corrupt line never blocks the loop.
 *
 * @param {{ repoRoot: string, month?: string|null, warn?: (msg: string) => void }} options
 */
async function listFeedbackEntries({ repoRoot, month = null, warn = () => {} }) {
  const dir = path.join(repoRoot, '.river', 'feedback');
  let files;
  try {
    files = (await fs.readdir(dir)).filter((f) => f.endsWith('.jsonl')).sort();
  } catch {
    return [];
  }
  if (month) files = files.filter((f) => f === `${month}.jsonl`);
  const entries = [];
  for (const file of files) {
    let raw;
    try {
      raw = await fs.readFile(path.join(dir, file), 'utf8');
    } catch (err) {
      warn(`⚠️  ${file}: unreadable, skipped (${err.message})`);
      continue;
    }
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      try {
        entries.push(JSON.parse(line));
      } catch {
        warn(`⚠️  ${file}: skipped invalid JSONL line`);
      }
    }
  }
  return entries;
}

/**
 * Execute the FEEDBACK_TO_FIXTURE.md conversion table for one entry:
 * return the repository action scaffold. Automation stops at scaffold
 * generation — applying it is a human decision in PR review
 * (skill-improvement-loop-design.md §6 non-goals).
 *
 * @returns {{ action: string, verify: string[], fixtureStub?: { suggestedPath: string, content: string }, command?: string, note?: string }}
 */
function buildFeedbackScaffold(entry) {
  const { feedbackType, skillId, evidence, findingFingerprint } = entry;
  const evidenceLine = evidence ? `\n<!-- evidence: ${evidence} -->\n` : '\n';
  switch (feedbackType) {
    case 'false_positive':
      return {
        action: 'guard fixture (should-not-detect)',
        verify: ['npm run eval:fixtures', 'npm run eval:repo-context'],
        fixtureStub: {
          suggestedPath: `tests/fixtures/review-eval/${skillId}-guard.md`,
          content:
            `# Guard fixture for ${skillId}\n${evidenceLine}\n` +
            '```diff\n# TODO: paste the diff that was falsely flagged\n```\n\nexpectNoFindings: true\n',
        },
      };
    case 'missed_issue':
      return {
        action: 'happy-path fixture (should-detect)',
        verify: [
          'npm run eval:fixtures',
          'npm run eval:repo-context',
          'npm run planner:eval:dataset',
        ],
        fixtureStub: {
          suggestedPath: `tests/fixtures/review-eval/${skillId}-happy.md`,
          content:
            `# Happy-path fixture for ${skillId}\n${evidenceLine}\n` +
            '```diff\n# TODO: paste the diff that should have been flagged\n```\n\nmustIncludeToken: TODO\n',
        },
      };
    case 'accepted_risk':
      return {
        action: 'suppression entry (rationale required)',
        verify: ['npm run skills:validate', 'npm run eval:regression'],
        command: `river suppression add --fingerprint ${findingFingerprint ?? '<16-hex>'} --feedback accepted_risk --rationale "${(evidence ?? '<why this risk is accepted>').replaceAll('"', '\\"')}"`,
      };
    case 'not_actionable':
    case 'unclear':
      return {
        action: 'SKILL.md output/wording improvement proposal',
        verify: ['npm run skills:validate'],
        note: `Review the output contract and wording of ${skillId}. Evidence: ${evidence ?? '(none)'}`,
      };
    case 'duplicate':
      return {
        action: 'routing update proposal',
        verify: ['npm run planner:eval:dataset', 'npm run skills:validate'],
        note: `Clarify the owner skill for findings currently duplicated with ${skillId}. Evidence: ${evidence ?? '(none)'}`,
      };
    case 'out_of_scope':
      return {
        action:
          'no repository change (finding valid but out of PR scope; consider a follow-up issue)',
        verify: ['npm run skills:validate'],
        note: `Finding is valid but out of scope for the reviewed change. Evidence: ${evidence ?? '(none)'}`,
      };
    case 'accepted':
    default:
      return {
        action: 'no change (optionally add a positive fixture)',
        verify: ['npm run eval:fixtures'],
      };
  }
}

;// CONCATENATED MODULE: ./src/lib/riverbed-memory.mjs




/**
 * Load the Riverbed Memory index from disk.
 * Returns empty structure if file doesn't exist (stateless fallback).
 *
 * @param {string} indexPath - Path to the index.json file
 * @returns {{ entries: object[], version: string }}
 */
function riverbed_memory_loadMemory(indexPath) {
  try {
    const raw = fs.readFileSync(indexPath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { entries: [], version: '1' };
    }
    throw err;
  }
}

/**
 * Append a memory entry to the index.
 * Creates the directory and file if they don't exist.
 *
 * @param {string} indexPath - Path to the index.json file
 * @param {object} entry - Entry conforming to riverbed-entry.schema.json
 */
function riverbed_memory_appendEntry(indexPath, entry) {
  const index = riverbed_memory_loadMemory(indexPath);

  // Validate required fields
  if (!entry.id || !entry.type || !entry.content || !entry.metadata) {
    throw new Error('Entry must have id, type, content, and metadata fields');
  }

  // Prevent duplicate IDs
  if (index.entries.some((e) => e.id === entry.id)) {
    throw new Error(`Duplicate entry ID: ${entry.id}`);
  }

  index.entries.push(entry);

  const dir = path.dirname(indexPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
}

/**
 * Load the index, apply a mutator to the entry with the given id, and persist.
 * The mutator receives the live entry object and mutates it in place (return
 * value is ignored). Kept deliberately small and generic so callers own the
 * transition semantics (e.g. promotion approval) while the load/write plumbing
 * and JSON formatting stay identical to appendEntry/supersede.
 *
 * @param {string} indexPath - Path to the index.json file
 * @param {string} id - id of the entry to update
 * @param {(entry: object) => void} mutate - in-place mutator
 * @returns {object} the updated entry
 */
function updateEntry(indexPath, id, mutate) {
  const index = riverbed_memory_loadMemory(indexPath);
  const entry = index.entries.find((e) => e.id === id);
  if (!entry) {
    throw new Error(`Entry not found: ${id}`);
  }
  mutate(entry);
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
  return entry;
}

/**
 * Query memory entries by filter criteria.
 * All filter fields are optional; entries must match ALL provided criteria.
 * By default, only active entries are returned.
 *
 * @param {{ entries: object[] }} index - Loaded memory index
 * @param {{ type?: string, tags?: string[], phase?: string, includeInactive?: boolean }} filter
 * @returns {object[]}
 */
function queryMemory(index, { type, tags, phase, includeInactive = false } = {}) {
  return index.entries.filter((entry) => {
    if (!includeInactive) {
      const status = entry.status ?? 'active';
      if (status !== 'active') return false;
    }
    if (type && entry.type !== type) return false;
    if (phase && entry.metadata?.phase !== phase) return false;
    if (tags && tags.length > 0) {
      const entryTags = entry.metadata?.tags ?? [];
      if (!tags.every((t) => entryTags.includes(t))) return false;
    }
    return true;
  });
}

/**
 * Supersede an entry by marking it as superseded and pointing to the new entry.
 *
 * @param {string} indexPath - Path to the index.json file
 * @param {string} oldId - ID of the entry to supersede
 * @param {string} newId - ID of the superseding entry
 */
function supersede(indexPath, oldId, newId) {
  const index = riverbed_memory_loadMemory(indexPath);
  const entry = index.entries.find((e) => e.id === oldId);
  if (!entry) {
    throw new Error(`Entry not found: ${oldId}`);
  }
  entry.status = 'superseded';
  entry.supersededBy = newId;
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
}

/**
 * Whether `entry.expiresAt` is present but is not a valid `expiresAt` value.
 * The single definition of "unparseable" — consumers that must branch on it (to
 * warn, or to refuse a destructive transition) call this instead of re-deriving
 * the parse.
 *
 * Validity is `parseExpiresAt` (src/lib/expires-at.mjs), the same definition the
 * CLI's `--expires` applies, rather than the raw `new Date(...)` this used to
 * do. `Date` accepts `"0"`, `"2026"` and `"2026-08-04 10:00"` — values the
 * schema rejects and the CLI exits 1 on — and silently reads them as an instant
 * nobody wrote (#1768). Such a value is now reported here as unparseable, which
 * routes it to each caller's declared `onUnparseable` direction instead of
 * passing it off as a deadline.
 *
 * @param {{ expiresAt?: string }} entry
 * @returns {boolean}
 */
function hasUnparseableExpiresAt(entry) {
  if (!entry?.expiresAt) return false;
  return Number.isNaN(expiresAtTimestamp(entry.expiresAt));
}

/**
 * Whether an entry's expiresAt timestamp has passed relative to `now`. Shared by
 * expireEntries, the Phase 3 promotion retire lifecycle and the suppression
 * lifecycle (isSuppressionExpired) so the expiry rule (`expiresAt <= now`) is
 * defined once.
 *
 * An unparseable timestamp has no single safe answer, so the caller must declare
 * one through `onUnparseable` (#1756). Comparing NaN is never among the choices:
 * it answers `false` for every operator, which hides the malformed value instead
 * of deciding about it.
 *
 * - `'expired'` — for READ-SIDE effect gating, where "expired" means the entry
 *   stops taking effect. `isSuppressionExpired` uses it: a suppression whose
 *   expiresAt is unparseable (e.g. the `--expires notadate` values that reached
 *   disk before #1746 was fixed) must not keep hiding findings forever.
 * - `'not-expired'` — for WRITE-SIDE lifecycle transitions that archive an
 *   entry. Archiving discards a promotion_candidate, and an unparseable string
 *   is no evidence that the deadline passed, so those call sites leave the entry
 *   alone and warn instead — which keeps the malformed value visible.
 *
 * The option is REQUIRED, with no default. A default would let a future
 * write-side call site omit it and silently inherit the read-side direction,
 * which is exactly how #1756 happened; omitting it now throws instead. Nothing
 * outside this repository deep-imports this module (`package.json` is
 * `"private": true` with no `main` / `exports` / `files`, no workflow publishes
 * to npm, and the plugin manifests do not ship `src/lib`), so there is no
 * external caller for a default to keep compatible.
 *
 * @param {{ expiresAt?: string }} entry
 * @param {Date} now
 * @param {{ onUnparseable: 'expired'|'not-expired' }} opts - required
 * @returns {boolean}
 */
function isExpired(entry, now, { onUnparseable } = {}) {
  if (onUnparseable !== 'expired' && onUnparseable !== 'not-expired') {
    // Fail fast rather than fall back: neither an omission nor a typo may
    // silently hand a write-side caller the destructive direction.
    throw new TypeError(
      `isExpired: onUnparseable is required and must be 'expired' or 'not-expired' (got ${JSON.stringify(onUnparseable)}).`
    );
  }
  if (!entry?.expiresAt) return false;
  // Same validity definition as hasUnparseableExpiresAt / the CLI's --expires
  // (src/lib/expires-at.mjs, #1768). The two must agree: a value one of them
  // calls unparseable and the other reads as an instant is exactly the split
  // that let `expiresAt reached` be recorded for a schema-invalid string.
  const timestamp = expiresAtTimestamp(entry.expiresAt);
  if (Number.isNaN(timestamp)) return onUnparseable === 'expired';
  return timestamp <= now.getTime();
}

/**
 * Archive active entries whose expiresAt timestamp has passed.
 *
 * Archiving is a write-side transition (for a promotion_candidate it amounts to
 * a discard), so an entry whose expiresAt cannot be parsed stays untouched and
 * is reported through `warn` — never archived on the strength of a string that
 * proves nothing about the deadline (#1756).
 *
 * Only an ACTIVE entry with an unparseable expiresAt is warned about: it is the
 * one this function would otherwise have archived. A already-archived or
 * superseded entry was never a candidate for the transition, so reporting it as
 * "left as-is instead of archived" would be the same kind of untrue statement
 * this change exists to remove.
 *
 * @param {string} indexPath - Path to the index.json file
 * @param {{ now?: Date, warn?: (msg: string) => void }} [opts] - injectable clock
 *   (defaults to real time) and warning sink (defaults to console.warn)
 * @returns {number} Number of entries archived
 */
function expireEntries(
  indexPath,
  { now = new Date(), warn = (msg) => console.warn(msg) } = {}
) {
  const index = riverbed_memory_loadMemory(indexPath);
  let count = 0;
  for (const entry of index.entries) {
    if (hasUnparseableExpiresAt(entry)) {
      if ((entry.status ?? 'active') === 'active') {
        warn(
          `Warning: entry ${entry.id} has an unparseable expiresAt (${JSON.stringify(entry.expiresAt)}); left as-is instead of archived.`
        );
      }
      continue;
    }
    // The guard above already returned for every unparseable value, so
    // `onUnparseable` cannot be reached from here. It is stated anyway because
    // the option is required, and stating the write-side direction keeps this
    // call site consistent with planPromotionRetire.
    if (
      isExpired(entry, now, { onUnparseable: 'not-expired' }) &&
      (entry.status ?? 'active') === 'active'
    ) {
      entry.status = 'archived';
      count++;
    }
  }
  if (count > 0) {
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n');
  }
  return count;
}

;// CONCATENATED MODULE: ./src/lib/promotion-candidates.mjs
// Promotion-candidate generation (Judgment Promotion Loop Phase 1, #1568-A)
// moved in-repo from scripts/feedback-rule-candidates.mjs so the generation
// contract has a stable, importable home under src/lib (#1624 / #1574 P0
// contract 4). The script keeps its detection CLI and now imports these
// builders instead of owning them.
//
// Two ID schemes live here:
//   - the legacy date-based id `RR-PC-<YYYY-MM-DD>-<clusterKey slug>` used by
//     `scripts/feedback-rule-candidates.mjs --promote` (kept so existing
//     entries and their approval history stay addressable), and
//   - the content-addressed id `RR-PC-<sha256(evidence|cluster|policy)[0:12]>`
//     used by `river promote propose` (#1574 P0 contract 4): re-running with
//     the same evidence converges on the same candidate.







// Default candidate lifetime (#1568 decision 6: expiresAt default 90 days,
// overridable). The "now" used to derive expiresAt is always injected so tests
// can pin it — no hardcoded Date.now() in the builders below.
const DEFAULT_EXPIRY_DAYS = 90;

// Minimum recurrence for a cluster to be a candidate (#1568-A).
const DEFAULT_MIN_RECURRENCE = 2;

// Version of the derivation policy that turns a (skillId, feedbackType)
// cluster into a rationale / proposedTarget — i.e. the SUGGESTED_ACTION table
// plus proposedTargetFor() below. It participates in the content hash so a
// policy change yields a new candidate id, while rationale wording itself is
// deliberately kept out of the hash (#1624 design §1.3).
const promotion_candidates_CANDIDATE_POLICY_VERSION = '1';

// Policy versions this build knows how to derive a candidate for. An arbitrary
// --policy-version would otherwise let the same evidence mint unlimited
// candidates, since the version participates in the content hash.
const promotion_candidates_KNOWN_POLICY_VERSIONS = Object.freeze(['1']);

// Length (hex chars) of the content hash kept in the candidate id.
const CONTENT_ID_HASH_LENGTH = 12;

// Upper bound / character set for skillId in --input entries. A skillId flows
// into the clusterKey, the candidate title and the Riverbed tags, so an
// unbounded or control-character-carrying value would corrupt those surfaces.
const MAX_SKILL_ID_LENGTH = 200;
const SKILL_ID_PATTERN = /^[\w.\-/:]+$/;

/** Recursively sort object keys so JSON.stringify is order-independent. */
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])])
    );
  }
  return value;
}

/**
 * Canonical (key-sorted) JSON serialization used for every content hash.
 *
 * Key order must not change a hash: the same evidence set rebuilt by another
 * code path (or read back from a stored candidate) has to re-derive the same
 * contentHash, and JSON.stringify preserves insertion order by default.
 *
 * @param {unknown} value
 * @returns {string}
 */
function promotion_candidates_canonicalJson(value) {
  return JSON.stringify(canonicalize(value ?? null));
}

const SUGGESTED_ACTION = {
  false_positive: 'guard fixture を追加し、skill の False-positive guards を強化する',
  missed_issue: 'happy-path fixture を追加し、skill の Rule / Heuristics を拡張する',
  not_actionable: 'SKILL.md の出力契約（Fix の具体性）を見直す',
  unclear: 'SKILL.md の文言・出力例を改善する',
  duplicate: 'routing（owner skill）を明確化する',
  accepted_risk: '繰り返し許容しているリスクをプロジェクトルール（.river/rules.md）へ昇格する',
  // `out_of_scope` also has a proposedTarget (riverbed) in proposedTargetFor();
  // keeping it out of this table let the two disagree, so it is listed here
  // explicitly rather than falling through to the generic action.
  out_of_scope: 'スコープ外として扱った判断を Riverbed Memory に記録する',
  accepted: null,
};

// Cluster feedback types this generator understands. Anything else (typically a
// --cluster-key typo) would silently become a human_judgment candidate and
// linger in the index, so it is rejected up front.
const KNOWN_CLUSTER_FEEDBACK_TYPES = Object.freeze(Object.keys(SUGGESTED_ACTION));

/**
 * Internal: group feedback entries into recurring (skillId, feedbackType)
 * classes with count >= min. `accepted` is a positive signal and never a
 * candidate. Shared by both findRuleCandidates() and the promotionCandidate
 * builders so the clusterKey stays exactly `(skillId, feedbackType)`
 * (#1568 decision 3).
 *
 * @param {Array<{skillId?: string, feedbackType?: string, pr?: number}>} entries
 * @param {number} min
 * @returns {Array<{ skillId: string, feedbackType: string, group: object[] }>}
 */
function groupRecurringFeedback(entries, min) {
  const groups = new Map();
  for (const entry of entries) {
    if (!entry?.skillId || !entry?.feedbackType) continue;
    if (entry.feedbackType === 'accepted') continue; // positive signal, nothing to codify
    const key = `${entry.skillId}::${entry.feedbackType}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }
  const result = [];
  for (const [key, group] of groups) {
    if (group.length < min) continue;
    const [skillId, feedbackType] = key.split('::');
    result.push({ skillId, feedbackType, group });
  }
  return result;
}

/**
 * Pure grouping: (skillId, feedbackType) classes with count >= min.
 *
 * @param {Array<{skillId?: string, feedbackType?: string, pr?: number}>} entries
 * @param {{ min?: number }} [options]
 */
function findRuleCandidates(entries, { min = DEFAULT_MIN_RECURRENCE } = {}) {
  const candidates = groupRecurringFeedback(entries, min).map(
    ({ skillId, feedbackType, group }) => ({
      skillId,
      feedbackType,
      count: group.length,
      prs: [...new Set(group.map((e) => e.pr).filter(Boolean))].sort((a, b) => a - b),
      suggestedAction: SUGGESTED_ACTION[feedbackType] ?? '改善フローで対応先を判断する',
    })
  );
  candidates.sort((a, b) => b.count - a.count);
  return candidates;
}

// Classification decision tree (design §3) reduced to a deterministic
// feedbackType -> promotion target map for Phase 1. Values are proposals only;
// human approval routes them into shared assets (#1568-B).
function proposedTargetFor(skillId, feedbackType) {
  switch (feedbackType) {
    case 'false_positive':
      return { kind: 'fixture', id: `${skillId}-guard` };
    case 'missed_issue':
      return { kind: 'fixture', id: `${skillId}-happy` };
    case 'accepted_risk':
      return { kind: 'rule', id: '.river/rules.md' };
    case 'not_actionable':
    case 'unclear':
      return { kind: 'skill', id: skillId };
    case 'duplicate':
      return { kind: 'routing', id: skillId };
    case 'out_of_scope':
      return { kind: 'riverbed', id: null };
    default:
      return { kind: 'human_judgment', id: null };
  }
}

/** Slugify a clusterKey into an id-safe fragment. */
function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Build the structured promotionCandidate contract body (design §2) for one
 * recurring class. Stored under context.promotionCandidate of a
 * `promotion_candidate` Riverbed entry. Auditable fields (rationale / scope /
 * exceptions / evidence) are populated here; scope/exceptions default to empty
 * so a human narrows them at approval time (generation vs. adoption stay
 * separated — this does not perform the approval transition).
 *
 * @param {{
 *   skillId: string,
 *   feedbackType: string,
 *   group: Array<{ pr?: number|null, findingFingerprint?: string|null, feedbackType: string }>,
 *   scope?: { paths: string[] },
 *   exceptions?: string[],
 * }} input
 */
function buildPromotionCandidate({
  skillId,
  feedbackType,
  group,
  scope = { paths: [] },
  exceptions = [],
}) {
  const count = group.length;
  return {
    recurrenceCount: count,
    detector: 'feedback-rule-candidates',
    clusterKey: `${skillId}::${feedbackType}`,
    evidence: group.map((e) => ({
      pr: Number.isInteger(e.pr) && e.pr > 0 ? e.pr : null,
      // findingFingerprint is nullable in Phase 1 (#1568 decision 2).
      findingFingerprint: e.findingFingerprint ?? null,
      feedbackType: e.feedbackType,
    })),
    rationale: `${skillId} の ${feedbackType} が ${count} 件再発したため昇格候補として検出。${
      SUGGESTED_ACTION[feedbackType] ?? '改善フローで対応先を判断する'
    }`,
    proposedTarget: proposedTargetFor(skillId, feedbackType),
    scope,
    exceptions,
    requiresHumanApproval: true,
    autoActions: ['detect-recurrence'],
    promotionStatus: 'candidate',
    supersedesReason: null,
  };
}

/**
 * Wrap a promotionCandidate body into a full Riverbed entry conforming to
 * schemas/riverbed-entry.schema.json (type: promotion_candidate). The entry
 * lifecycle `status` stays `active` (the record is live); the candidate's own
 * approval state lives in context.promotionCandidate.promotionStatus.
 *
 * `now` is injected (never Date.now()) so expiresAt (default now + 90 days) is
 * deterministic under test. `expiresInDays` overrides the default (#1568
 * decision 6).
 *
 * @param {{
 *   skillId: string,
 *   feedbackType: string,
 *   group: object[],
 *   now?: Date,
 *   expiresInDays?: number,
 *   scope?: { paths: string[] },
 *   exceptions?: string[],
 *   id?: string,
 *   author?: string,
 * }} input
 */
function buildPromotionCandidateEntry({
  skillId,
  feedbackType,
  group,
  now = new Date(),
  expiresInDays = DEFAULT_EXPIRY_DAYS,
  scope,
  exceptions,
  id,
  author = 'river-review',
}) {
  const promotionCandidate = buildPromotionCandidate({
    skillId,
    feedbackType,
    group,
    scope,
    exceptions,
  });
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
  const clusterKey = promotionCandidate.clusterKey;
  return {
    id: id ?? `RR-PC-${createdAt.slice(0, 10)}-${slugify(clusterKey)}`,
    type: 'promotion_candidate',
    title: `Promotion candidate: ${clusterKey}`,
    content: promotionCandidate.rationale,
    status: 'active',
    expiresAt,
    context: { promotionCandidate },
    metadata: {
      createdAt,
      author,
      tags: ['promotion-candidate', skillId, feedbackType],
      summary: `${skillId} × ${feedbackType} が ${group.length} 件再発`,
    },
  };
}

/**
 * Build promotion_candidate Riverbed entries for every recurring class in the
 * feedback set (count >= min). Detection reuses the same grouping as
 * findRuleCandidates so the clusterKey is unchanged; each entry carries the
 * full auditable contract. Sorted by recurrenceCount descending.
 *
 * @param {object[]} entries
 * @param {{ min?: number, now?: Date, expiresInDays?: number }} [options]
 * @returns {object[]} Riverbed entries (schema: promotion_candidate)
 */
function buildPromotionCandidates(
  entries,
  { min = DEFAULT_MIN_RECURRENCE, now = new Date(), expiresInDays = DEFAULT_EXPIRY_DAYS } = {}
) {
  return groupRecurringFeedback(entries, min)
    .map(({ skillId, feedbackType, group }) =>
      buildPromotionCandidateEntry({ skillId, feedbackType, group, now, expiresInDays })
    )
    .sort(
      (a, b) =>
        b.context.promotionCandidate.recurrenceCount - a.context.promotionCandidate.recurrenceCount
    );
}

/**
 * Build the structured artifact payload written by `--out`.
 *
 * Minimal shape: metadata plus the same per-candidate fields already used by
 * `--json` stdout (`{skillId, feedbackType, count, prs, suggestedAction}`), so
 * a future CI artifact / improvement-flow consumer has one contract to read
 * regardless of which output mode produced it.
 *
 * @param {{ entriesCount: number, min: number, candidates: ReturnType<typeof findRuleCandidates>, now?: Date }} options
 */
function buildCandidatesArtifact({ entriesCount, min, candidates, now = new Date() }) {
  return {
    generatedAt: now.toISOString(),
    threshold: min,
    entries: entriesCount,
    candidates,
  };
}

/**
 * Write the artifact payload to `outPath` as pretty-printed JSON, creating
 * parent directories as needed. Pure I/O helper kept separate from
 * `buildCandidatesArtifact` so tests can validate the JSON shape without
 * touching the filesystem.
 *
 * @param {string} outPath
 * @param {ReturnType<typeof buildCandidatesArtifact>} payload
 */
async function writeCandidatesArtifact(outPath, payload) {
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

class PromotionProposalError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PromotionProposalError';
  }
}

/**
 * Normalize the evidence set that feeds the content hash (#1624 design §1.3).
 *
 * Each feedback entry becomes `{ feedbackType, findingFingerprint, pr }`, plus
 * `timestamp` when the fingerprint is absent — without a fingerprint two
 * entries from the same PR and type are otherwise indistinguishable, so the
 * timestamp keeps them apart. Elements are deduplicated and sorted so evidence
 * ordering in the input file never changes the resulting id.
 *
 * @param {object[]} entries
 * @returns {{ evidence: object[], fingerprintless: boolean }}
 */
function promotion_candidates_normalizeEvidence(entries) {
  let fingerprintless = false;
  const normalized = entries.map((entry) => {
    // Unicode normalization keeps visually identical strings from producing two
    // different hashes (NFC vs NFD input files).
    const fingerprint = promotion_candidates_nfc(entry.findingFingerprint ?? null);
    const pr = Number.isInteger(entry.pr) && entry.pr > 0 ? entry.pr : null;
    if (fingerprint === null) {
      fingerprintless = true;
      // Without a fingerprint the timestamp is a hash input, so a non-string
      // value (an object, a Date, a number) would either serialize by key order
      // or lose precision and make the id non-deterministic. Reject instead.
      if (entry.timestamp != null && typeof entry.timestamp !== 'string') {
        throw new PromotionProposalError(
          'evidence without findingFingerprint must carry a string timestamp ' +
            `(got ${typeof entry.timestamp}); it participates in the content hash.`
        );
      }
      return {
        feedbackType: promotion_candidates_nfc(entry.feedbackType),
        findingFingerprint: null,
        pr,
        timestamp: promotion_candidates_nfc(entry.timestamp ?? null),
      };
    }
    return { feedbackType: promotion_candidates_nfc(entry.feedbackType), findingFingerprint: fingerprint, pr };
  });
  const unique = new Map();
  // canonicalJson (not JSON.stringify) so the dedup key — and therefore the
  // sort order of the hashed evidence array — never depends on key order.
  for (const item of normalized) unique.set(promotion_candidates_canonicalJson(item), item);
  const evidence = [...unique.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return {
    evidence: evidence.map(([, item]) => item),
    fingerprintless,
    // How many input rows collapsed into an existing evidence item. Callers use
    // this both for the recurrence check (duplicated rows must not satisfy the
    // minimum) and to warn that the input was not the selection it looked like.
    duplicatesRemoved: normalized.length - unique.size,
  };
}

/**
 * NFC-normalize a string; pass through null/undefined and non-strings.
 *
 * Exported so every content-addressed surface normalizes identically: a
 * consumer that skips it (or rolls its own) makes visually identical strings
 * hash — or compare — differently on one side of the loop only.
 */
function promotion_candidates_nfc(value) {
  return typeof value === 'string' ? value.normalize('NFC') : (value ?? null);
}

/**
 * Trim and NFC-normalize a string; blank or non-string values become null.
 *
 * Exported as the ONE implementation every downstream reader shares
 * (`shadow-aggregate.mjs`, `paired-replay.mjs`). Two near-identical local copies
 * — one trimming only, one trimming and normalizing — silently disagreed on
 * NFD input, which is a latent id-divergence the moment they feed the same
 * hash.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
function nonEmptyNfcString(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  return promotion_candidates_nfc(value.trim());
}

/**
 * Validate one feedback entry against the capture contract in feedback.mjs
 * (`buildFeedbackEntry`). `--input` is caller-supplied data, so an unvalidated
 * entry would flow straight into the Riverbed index and break
 * schemas/riverbed-entry.schema.json invariants (e.g. the 16-hex
 * findingFingerprint pattern).
 *
 * @param {object} entry
 * @returns {string|null} error message, or null when the entry is valid
 */
function validateFeedbackEntryShape(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return 'entry must be a JSON object.';
  }
  if (typeof entry.skillId !== 'string' || !entry.skillId.trim()) {
    return 'skillId must be a non-empty string.';
  }
  if (entry.skillId.length > MAX_SKILL_ID_LENGTH) {
    return `skillId must be at most ${MAX_SKILL_ID_LENGTH} characters (got ${entry.skillId.length}).`;
  }
  if (!SKILL_ID_PATTERN.test(entry.skillId)) {
    // Control characters and separators would leak into the clusterKey, the
    // candidate title and the Riverbed tags, where they are neither escaped
    // nor round-trippable.
    return 'skillId must contain only letters, digits, underscore, dot, hyphen, slash, or colon.';
  }
  if (!FEEDBACK_TYPES.includes(entry.feedbackType)) {
    return `feedbackType "${entry.feedbackType}" is not one of: ${FEEDBACK_TYPES.join(', ')}.`;
  }
  if (
    entry.findingFingerprint != null &&
    !(
      typeof entry.findingFingerprint === 'string' &&
      /^[0-9a-f]{16}$/.test(entry.findingFingerprint)
    )
  ) {
    return 'findingFingerprint must be 16 lowercase hex chars or null.';
  }
  if (entry.pr != null && !(Number.isInteger(entry.pr) && entry.pr > 0)) {
    return 'pr must be a positive integer or null.';
  }
  return null;
}

/**
 * Compute the content-addressed candidate id: sha256 over the canonical
 * `{ clusterKey, evidence, policyVersion }` triple fixed by #1574 P0 contract 4.
 * Timestamps of the run, rationale wording and proposedTarget are deliberately
 * excluded (they are derived from policyVersion), so the same evidence always
 * converges on the same candidate.
 *
 * @param {{ clusterKey: string, evidence: object[], policyVersion?: string }} input
 * @returns {{ contentHash: string, candidateId: string, canonical: string }}
 */
function promotion_candidates_computeCandidateContentHash({
  clusterKey,
  evidence,
  policyVersion = promotion_candidates_CANDIDATE_POLICY_VERSION,
}) {
  // Key-sorted serialization, so the hash is re-derivable from any object that
  // holds the same data regardless of how its keys were inserted — including
  // the evidence array read back from a stored candidate entry.
  const canonical = promotion_candidates_canonicalJson({ clusterKey, evidence, policyVersion });
  const contentHash = createHash('sha256').update(canonical).digest('hex');
  return {
    contentHash,
    candidateId: `RR-PC-${contentHash.slice(0, CONTENT_ID_HASH_LENGTH)}`,
    canonical,
  };
}

/**
 * Split `skillId::feedbackType`, normalize both components, and reject
 * malformed cluster keys.
 *
 * SSoT for cluster-key normalization: NFC over the whole string, split on
 * `::`, then trim EACH component and rejoin. A consumer that only trims the
 * whole string (`" a ::b "` → `"a ::b"`) hashes a different clusterKey than
 * this function produces, so the same evidence mints two different candidate
 * ids. Exported for exactly that reason — do not re-implement it.
 *
 * @param {string} clusterKey
 * @param {{ label?: string }} [options] label used in the error message
 * @returns {{ skillId: string, feedbackType: string, clusterKey: string }}
 */
function normalizeClusterKey(clusterKey, { label = '--cluster-key' } = {}) {
  const parts = String(clusterKey ?? '')
    .normalize('NFC')
    .split('::');
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
    throw new PromotionProposalError(
      `${label} must be "<skillId>::<feedbackType>" (got: ${clusterKey ?? '(none)'}).`
    );
  }
  const skillId = parts[0].trim();
  const feedbackType = parts[1].trim();
  return { skillId, feedbackType, clusterKey: `${skillId}::${feedbackType}` };
}

/**
 * Build the content-addressed promotion_candidate entry for one cluster.
 *
 * Validation is deliberately mechanical (the "is this worth promoting?"
 * judgment stays with the caller, #1624 design §2): every input entry must
 * belong to `clusterKey`, `accepted` is never promotable, and the cluster must
 * reach `min` recurrences.
 *
 * @param {{
 *   entries: object[],
 *   clusterKey: string,
 *   now?: Date,
 *   expiresInDays?: number,
 *   policyVersion?: string,
 *   min?: number,
 * }} input
 * @returns {{ entry: object, candidateId: string, contentHash: string, clusterKey: string, policyVersion: string, shadowOnly: boolean }}
 */
function buildProposedCandidate({
  entries,
  clusterKey,
  now = new Date(),
  expiresInDays = DEFAULT_EXPIRY_DAYS,
  policyVersion = promotion_candidates_CANDIDATE_POLICY_VERSION,
  min = DEFAULT_MIN_RECURRENCE,
}) {
  const { skillId, feedbackType } = normalizeClusterKey(clusterKey);
  if (feedbackType === 'accepted') {
    throw new PromotionProposalError(
      'feedbackType "accepted" is a positive signal and is never a promotion candidate.'
    );
  }
  if (!KNOWN_CLUSTER_FEEDBACK_TYPES.includes(feedbackType)) {
    throw new PromotionProposalError(
      `--cluster-key feedbackType "${feedbackType}" is unknown. Expected one of: ${KNOWN_CLUSTER_FEEDBACK_TYPES.filter((t) => t !== 'accepted').join(', ')}.`
    );
  }
  if (!promotion_candidates_KNOWN_POLICY_VERSIONS.includes(String(policyVersion))) {
    throw new PromotionProposalError(
      `--policy-version "${policyVersion}" is unknown. Expected one of: ${promotion_candidates_KNOWN_POLICY_VERSIONS.join(', ')}.`
    );
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new PromotionProposalError('--input contained no feedback entries.');
  }
  entries.forEach((entry, i) => {
    const problem = validateFeedbackEntryShape(entry);
    if (problem) {
      throw new PromotionProposalError(`--input entry #${i + 1} is invalid: ${problem}`);
    }
  });
  const mismatched = entries.filter(
    (e) => `${e?.skillId}::${e?.feedbackType}` !== `${skillId}::${feedbackType}`
  );
  if (mismatched.length) {
    // Filtering silently would hide a caller-side selection bug (#1624 §1.1).
    const sample = mismatched
      .slice(0, 3)
      .map((e) => `${e?.skillId ?? '(none)'}::${e?.feedbackType ?? '(none)'}`)
      .join(', ');
    throw new PromotionProposalError(
      `--input contains ${mismatched.length} entr${mismatched.length === 1 ? 'y' : 'ies'} outside --cluster-key ${clusterKey} (e.g. ${sample}). Filter the input instead of relying on implicit filtering.`
    );
  }
  // The deduplicated evidence set is the single source of truth for the
  // recurrence check, the recurrenceCount and the content hash. Counting raw
  // input rows here would let the same evidence, duplicated across two lines,
  // satisfy the minimum while hashing as one item.
  const { evidence, fingerprintless, duplicatesRemoved } = promotion_candidates_normalizeEvidence(entries);
  if (evidence.length < min) {
    const dupNote = duplicatesRemoved
      ? ` (${entries.length} input rows, ${duplicatesRemoved} duplicate${duplicatesRemoved === 1 ? '' : 's'} removed)`
      : '';
    throw new PromotionProposalError(
      `--input has ${evidence.length} unique evidence item${evidence.length === 1 ? '' : 's'}${dupNote} for ${clusterKey}, below the minimum recurrence of ${min}.`
    );
  }

  const { contentHash, candidateId } = promotion_candidates_computeCandidateContentHash({
    clusterKey: `${skillId}::${feedbackType}`,
    evidence,
    policyVersion,
  });
  const entry = buildPromotionCandidateEntry({
    skillId,
    feedbackType,
    // Deduplicated evidence, so recurrenceCount and the stored evidence array
    // match what the hash was computed over.
    group: evidence,
    now,
    expiresInDays,
    id: candidateId,
  });
  // Store the EXACT evidence array the hash was computed over. buildPromotionCandidate
  // re-projects its `group` into `{ pr, findingFingerprint, feedbackType }`, which drops
  // the `timestamp` that fingerprintless evidence hashes on (and, for fingerprintless
  // input, collapses distinct rows into duplicates that contradict recurrenceCount).
  // Re-deriving contentHash from the stored entry then always mismatched.
  entry.context.promotionCandidate.evidence = evidence;
  // Persist the hash inputs so a later reader can re-derive and verify the id
  // instead of trusting it (the id itself is a 12-hex truncation).
  entry.context.promotionCandidate.contentHash = contentHash;
  entry.context.promotionCandidate.policyVersion = policyVersion;
  return {
    entry,
    candidateId,
    contentHash,
    clusterKey: `${skillId}::${feedbackType}`,
    policyVersion,
    evidenceCount: evidence.length,
    duplicatesRemoved,
    // Contract 5: evidence without a fingerprint stays Shadow-only (no
    // automatic experiment / promotion). Surfaced in the output only.
    shadowOnly: fingerprintless,
  };
}

/**
 * Propose one promotion candidate into a Riverbed index (`river promote
 * propose`). Idempotent by construction: the candidate id is the content hash,
 * so a re-run with the same evidence detects the existing entry and reports
 * convergence instead of appending a duplicate.
 *
 * @param {{
 *   entries: object[],
 *   clusterKey: string,
 *   indexPath: string,
 *   now?: Date,
 *   expiresInDays?: number,
 *   policyVersion?: string,
 *   min?: number,
 *   dryRun?: boolean,
 * }} input
 * @returns {{
 *   created: boolean,
 *   wouldCreate: boolean,
 *   dryRun: boolean,
 *   candidateId: string,
 *   contentHash: string,
 *   clusterKey: string,
 *   policyVersion: string,
 *   shadowOnly: boolean,
 *   entry: object,
 *   existing: null | { candidateId: string, promotionStatus: string|null, status: string|null },
 * }}
 */
function proposePromotionCandidate({
  entries,
  clusterKey,
  indexPath,
  now = new Date(),
  expiresInDays = DEFAULT_EXPIRY_DAYS,
  policyVersion = promotion_candidates_CANDIDATE_POLICY_VERSION,
  min = DEFAULT_MIN_RECURRENCE,
  dryRun = false,
}) {
  const built = buildProposedCandidate({
    entries,
    clusterKey,
    now,
    expiresInDays,
    policyVersion,
    min,
  });
  const index = loadMemory(indexPath);
  const existingEntry =
    index.entries.find((e) => e.id === built.candidateId && e.type === 'promotion_candidate') ??
    null;
  let convergenceNote = null;
  if (existingEntry) {
    const storedCandidate = existingEntry.context?.promotionCandidate ?? {};
    const storedHash = storedCandidate.contentHash ?? null;
    if (storedHash && storedHash !== built.contentHash) {
      // Same 12-hex id, different full hash: a truncation collision. Writing or
      // silently reusing either side would corrupt the audit trail.
      throw new PromotionProposalError(
        `Candidate id ${built.candidateId} already exists with a different contentHash ` +
          `(stored ${storedHash}, computed ${built.contentHash}). Refusing to converge on a colliding id.`
      );
    }
    const storedCount = storedCandidate.recurrenceCount ?? null;
    if (storedCount !== null && storedCount !== built.evidenceCount) {
      // Hash equality means the evidence set matched, so a differing count can
      // only come from an entry written by another code path. Say so instead of
      // silently discarding the freshly built entry.
      convergenceNote = `input had ${built.evidenceCount} evidence, stored has ${storedCount} — not updated`;
    } else if (!storedHash) {
      convergenceNote = 'stored entry predates contentHash persistence — not updated';
    }
  }
  const existing = existingEntry
    ? {
        candidateId: existingEntry.id,
        promotionStatus: existingEntry.context?.promotionCandidate?.promotionStatus ?? null,
        status: existingEntry.status ?? null,
        contentHash: existingEntry.context?.promotionCandidate?.contentHash ?? null,
        recurrenceCount: existingEntry.context?.promotionCandidate?.recurrenceCount ?? null,
      }
    : null;
  const wouldCreate = !existingEntry;
  let created = false;
  if (wouldCreate && !dryRun) {
    try {
      appendEntry(indexPath, built.entry);
    } catch (err) {
      // Reachable when an entry of another type already owns this id: the
      // lookup above is type-filtered, appendEntry's uniqueness check is not.
      throw new PromotionProposalError(
        `Cannot write candidate ${built.candidateId} to ${indexPath}: ${err.message}`
      );
    }
    created = true;
  }
  return {
    // `created` is true only when this call wrote the entry; `wouldCreate`
    // reports whether the candidate was absent (so --dry-run can distinguish
    // "nothing written because it exists" from "nothing written because of
    // --dry-run").
    created,
    wouldCreate,
    dryRun,
    candidateId: built.candidateId,
    contentHash: built.contentHash,
    clusterKey: built.clusterKey,
    policyVersion: built.policyVersion,
    shadowOnly: built.shadowOnly,
    evidenceCount: built.evidenceCount,
    duplicatesRemoved: built.duplicatesRemoved,
    convergenceNote,
    entry: existingEntry ?? built.entry,
    existing,
  };
}

/**
 * Read feedback entries from an explicit JSONL file (`--input`). Unlike
 * listFeedbackEntries() this takes the exact selection made by the caller
 * (#1574 Detect) rather than scanning the repository, and a malformed line is
 * fatal — silently skipping evidence would change the content hash.
 *
 * @param {string} inputPath
 * @returns {Promise<object[]>}
 */
async function readFeedbackJsonl(inputPath) {
  let raw;
  try {
    raw = await fs.readFile(inputPath, 'utf8');
  } catch (err) {
    throw new PromotionProposalError(`Cannot read --input ${inputPath}: ${err.message}`);
  }
  const entries = [];
  const lines = raw.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    let parsedLine;
    try {
      parsedLine = JSON.parse(line);
    } catch (err) {
      throw new PromotionProposalError(
        `Invalid JSONL in ${inputPath} at line ${i + 1}: ${err.message}`
      );
    }
    // Schema violations are rejected here, not filtered: an entry that reaches
    // the index must satisfy schemas/riverbed-entry.schema.json.
    const problem = validateFeedbackEntryShape(parsedLine);
    if (problem) {
      throw new PromotionProposalError(
        `Invalid feedback entry in ${inputPath} at line ${i + 1}: ${problem}`
      );
    }
    entries.push(parsedLine);
  }
  return entries;
}

;// CONCATENATED MODULE: ./node_modules/minimatch/node_modules/balanced-match/dist/esm/index.js
const balanced = (a, b, str) => {
    const ma = a instanceof RegExp ? maybeMatch(a, str) : a;
    const mb = b instanceof RegExp ? maybeMatch(b, str) : b;
    const r = ma !== null && mb != null && range(ma, mb, str);
    return (r && {
        start: r[0],
        end: r[1],
        pre: str.slice(0, r[0]),
        body: str.slice(r[0] + ma.length, r[1]),
        post: str.slice(r[1] + mb.length),
    });
};
const maybeMatch = (reg, str) => {
    const m = str.match(reg);
    return m ? m[0] : null;
};
const range = (a, b, str) => {
    let begs, beg, left, right = undefined, result;
    let ai = str.indexOf(a);
    let bi = str.indexOf(b, ai + 1);
    let i = ai;
    if (ai >= 0 && bi > 0) {
        if (a === b) {
            return [ai, bi];
        }
        begs = [];
        left = str.length;
        while (i >= 0 && !result) {
            if (i === ai) {
                begs.push(i);
                ai = str.indexOf(a, i + 1);
            }
            else if (begs.length === 1) {
                const r = begs.pop();
                if (r !== undefined)
                    result = [r, bi];
            }
            else {
                beg = begs.pop();
                if (beg !== undefined && beg < left) {
                    left = beg;
                    right = bi;
                }
                bi = str.indexOf(b, i + 1);
            }
            i = ai < bi && ai >= 0 ? ai : bi;
        }
        if (begs.length && right !== undefined) {
            result = [left, right];
        }
    }
    return result;
};
//# sourceMappingURL=index.js.map
;// CONCATENATED MODULE: ./node_modules/minimatch/node_modules/brace-expansion/dist/esm/index.js

const escSlash = '\0SLASH' + Math.random() + '\0';
const escOpen = '\0OPEN' + Math.random() + '\0';
const escClose = '\0CLOSE' + Math.random() + '\0';
const escComma = '\0COMMA' + Math.random() + '\0';
const escPeriod = '\0PERIOD' + Math.random() + '\0';
const escSlashPattern = new RegExp(escSlash, 'g');
const escOpenPattern = new RegExp(escOpen, 'g');
const escClosePattern = new RegExp(escClose, 'g');
const escCommaPattern = new RegExp(escComma, 'g');
const escPeriodPattern = new RegExp(escPeriod, 'g');
const slashPattern = /\\\\/g;
const openPattern = /\\{/g;
const closePattern = /\\}/g;
const commaPattern = /\\,/g;
const periodPattern = /\\\./g;
const EXPANSION_MAX = 100_000;
// `EXPANSION_MAX` caps the *number* of expansions, but not their length. An
// input like `'{a,b}'.repeat(1500)` stays under that count - its output is
// truncated to 100k results - while making every result ~1500 characters
// long. The result set, and the intermediate arrays built while combining
// brace sets, then grow large enough to exhaust memory and crash the process
// (CVE-2026-14257). `EXPANSION_MAX_LENGTH` bounds the total number of
// characters the accumulator may hold at any point, so memory stays flat no
// matter how many brace groups are chained. The limit sits well above any
// realistic expansion (100k results hitting `EXPANSION_MAX` measure ~1M
// characters) so legitimate input is unaffected.
const EXPANSION_MAX_LENGTH = 4_000_000;
// `expand_` recurses once per level of brace *nesting* - both when expanding a
// set's comma members and when re-wrapping a set whose body is a single part.
// The CVE-2026-14257 fix made the *tail* iterative (recursion on `m.post`, one
// level per chained group), which left nesting depth unbounded: about 3,100
// levels of `{{{...a,b...}}}` - only ~6KB of input - exhausted the native stack
// and crashed the process. `EXPANSION_MAX_DEPTH` bounds how deep the parser
// will follow nesting. It sits far above any realistic pattern and well below
// the depth at which the stack runs out.
const EXPANSION_MAX_DEPTH = 1_000;
// Bash keeps a quirk where a brace group followed by a comma set still expands
// (`{a},b}`). The parser implements it by rewriting the string and restarting
// the scan, absorbing one `}` per pass. `n` trailing braces therefore cost `n`
// full passes over a string that itself grows by one `escClose` sentinel each
// time - quadratic in `n`, with a ~26x constant from the sentinel's length.
// 128KB of `'{a}' + '}'.repeat(n) + ',z}'` blocked the event loop for 27
// seconds to produce two results. `EXPANSION_MAX_REWRITES` bounds how many
// times the scan may restart. Real `{a},b}` input needs a handful.
const EXPANSION_MAX_REWRITES = 1_000;
function numeric(str) {
    return !isNaN(str) ? parseInt(str, 10) : str.charCodeAt(0);
}
function escapeBraces(str) {
    return str
        .replace(slashPattern, escSlash)
        .replace(openPattern, escOpen)
        .replace(closePattern, escClose)
        .replace(commaPattern, escComma)
        .replace(periodPattern, escPeriod);
}
function unescapeBraces(str) {
    return str
        .replace(escSlashPattern, '\\')
        .replace(escOpenPattern, '{')
        .replace(escClosePattern, '}')
        .replace(escCommaPattern, ',')
        .replace(escPeriodPattern, '.');
}
// Like `target.push(...items)` but doesn't overflow the stack
function pushAll(target, items) {
    for (let i = 0; i < items.length; i++) {
        target.push(items[i]);
    }
}
/**
 * Basically just str.split(","), but handling cases
 * where we have nested braced sections, which should be
 * treated as individual members, like {a,{b,c},d}
 */
function parseCommaParts(str) {
    const parts = [];
    // Walk the brace groups iteratively. Recursing on `post` once per group let a
    // chain of them exhaust the stack - the parsing-side counterpart to
    // the `expand_` overflow fixed for CVE-2026-14257, and not something `max` or
    // `maxLength` can bound, since it happens before expansion.
    //
    // The part the next chunk continues
    let carry = '';
    for (;;) {
        const m = balanced('{', '}', str);
        if (!m) {
            const tail = str.split(',');
            tail[0] = carry + tail[0];
            pushAll(parts, tail);
            return parts;
        }
        const { pre, body, post } = m;
        const p = pre.split(',');
        p[0] = carry + p[0];
        p[p.length - 1] += '{' + body + '}';
        if (!post.length) {
            pushAll(parts, p);
            return parts;
        }
        carry = p.pop();
        pushAll(parts, p);
        str = post;
    }
}
function expand(str, options = {}) {
    if (!str) {
        return [];
    }
    const { max = EXPANSION_MAX, maxLength = EXPANSION_MAX_LENGTH, maxDepth = EXPANSION_MAX_DEPTH, maxRewrites = EXPANSION_MAX_REWRITES, } = options;
    // I don't know why Bash 4.3 does this, but it does.
    // Anything starting with {} will have the first two bytes preserved
    // but *only* at the top level, so {},a}b will not expand to anything,
    // but a{},b}c will be expanded to [a}c,abc].
    // One could argue that this is a bug in Bash, but since the goal of
    // this module is to match Bash's rules, we escape a leading {}
    if (str.slice(0, 2) === '{}') {
        str = '\\{\\}' + str.slice(2);
    }
    return expand_(escapeBraces(str), max, maxLength, maxDepth, 0, maxRewrites, true).map(unescapeBraces);
}
function embrace(str) {
    return '{' + str + '}';
}
function isPadded(el) {
    return /^-?0\d/.test(el);
}
function lte(i, y) {
    return i <= y;
}
function gte(i, y) {
    return i >= y;
}
// Build `{ acc[a] + pre + values[v] }` for every combination, capping the
// number of results at `max` and the total number of characters at `maxLength`.
// This is the one place output grows, so bounding it here keeps the single
// accumulator - and therefore memory - flat regardless of how many brace groups
// are combined (CVE-2026-14257).
function combine(acc, pre, values, max, maxLength, dropEmpties) {
    const out = [];
    let length = 0;
    for (let a = 0; a < acc.length; a++) {
        for (let v = 0; v < values.length; v++) {
            if (out.length >= max)
                return out;
            const expansion = acc[a] + pre + values[v];
            // Bash drops empty results at the top level. Skip them before they count
            // against `max`, so `max` bounds the number of *kept* results.
            if (dropEmpties && !expansion)
                continue;
            if (length + expansion.length > maxLength)
                return out;
            out.push(expansion);
            length += expansion.length;
        }
    }
    return out;
}
// The expansion values of a single numeric (`1..5`) or alphabetic (`a..e..2`)
// sequence body.
function expandSequence(body, isAlphaSequence, max, maxLength) {
    const n = body.split(/\.\./);
    const N = [];
    // A sequence body always splits into two or three parts, but the compiler
    // can't know that.
    /* c8 ignore start */
    if (n[0] === undefined || n[1] === undefined) {
        return N;
    }
    /* c8 ignore stop */
    const x = numeric(n[0]);
    const y = numeric(n[1]);
    const width = Math.max(n[0].length, n[1].length);
    let incr = n.length === 3 && n[2] !== undefined ?
        Math.max(Math.abs(numeric(n[2])), 1)
        : 1;
    let test = lte;
    const reverse = y < x;
    if (reverse) {
        incr *= -1;
        test = gte;
    }
    const pad = n.some(isPadded);
    let length = 0;
    for (let i = x; test(i, y) && N.length < max; i += incr) {
        let c;
        if (isAlphaSequence) {
            c = String.fromCharCode(i);
            if (c === '\\') {
                c = '';
            }
        }
        else {
            c = String(i);
            if (pad) {
                const need = width - c.length;
                if (need > 0) {
                    const z = new Array(need + 1).join('0');
                    if (i < 0) {
                        c = '-' + z + c.slice(1);
                    }
                    else {
                        c = z + c;
                    }
                }
            }
        }
        if (length + c.length > maxLength)
            break;
        N.push(c);
        length += c.length;
    }
    return N;
}
function expand_(str, max, maxLength, maxDepth, depth, maxRewrites, isTop) {
    // Too deeply nested to keep following: treat the rest as literal, the same
    // way a group that cannot expand is already handled. Truncating rather than
    // throwing keeps `expand` total, matching `max` and `maxLength`.
    if (depth > maxDepth) {
        return [str];
    }
    // Consume the string's top-level brace groups left to right, threading a
    // running set of combined prefixes (`acc`). Expanding the tail iteratively -
    // rather than recursing on `m.post` once per group - keeps the native stack
    // depth constant, so deeply chained input (`'{a,b}'.repeat(3000)`) can no
    // longer overflow the stack, and leaves a single accumulator whose size
    // `maxLength` bounds directly (CVE-2026-14257).
    let acc = [''];
    // Bash drops empty results, but only when the *first* top-level group is a
    // comma set - a sequence like `{a..\}` may legitimately yield ''. The drop
    // is on the final strings, so it is applied to whichever `combine` produces
    // them (the one with no brace set left in the tail).
    // How many times the `{a},b}` rewrite below has restarted the scan. Each pass
    // re-reads the whole string, so leaving this unbounded is quadratic.
    let rewrites = 0;
    let dropEmpties = false;
    let firstGroup = true;
    for (;;) {
        const m = balanced('{', '}', str);
        // No brace set left: the rest of the string is literal.
        if (!m) {
            return combine(acc, str, [''], max, maxLength, dropEmpties);
        }
        // no need to expand pre, since it is guaranteed to be free of brace-sets
        const pre = m.pre;
        if (/\$$/.test(pre)) {
            acc = combine(acc, pre + '{' + m.body + '}', [''], max, maxLength, dropEmpties && !m.post.length);
            firstGroup = false;
            if (!m.post.length)
                break;
            str = m.post;
            continue;
        }
        const isNumericSequence = /^-?\d+\.\.-?\d+(?:\.\.-?\d+)?$/.test(m.body);
        const isAlphaSequence = /^[a-zA-Z]\.\.[a-zA-Z](?:\.\.-?\d+)?$/.test(m.body);
        const isSequence = isNumericSequence || isAlphaSequence;
        const isOptions = m.body.indexOf(',') >= 0;
        if (!isSequence && !isOptions) {
            // {a},b}
            if (rewrites < maxRewrites && m.post.match(/,(?!,).*\}/)) {
                rewrites++;
                str = m.pre + '{' + m.body + escClose + m.post;
                isTop = true;
                continue;
            }
            // Nothing here expands, so the whole remaining string is literal.
            return combine(acc, pre + '{' + m.body + '}' + m.post, [''], max, maxLength, dropEmpties);
        }
        if (firstGroup) {
            dropEmpties = isTop && !isSequence;
            firstGroup = false;
        }
        let values;
        if (isSequence) {
            values = expandSequence(m.body, isAlphaSequence, max, maxLength);
        }
        else {
            let n = parseCommaParts(m.body);
            if (n.length === 1 && n[0] !== undefined) {
                // x{{a,b}}y ==> x{a}y x{b}y
                n = expand_(n[0], max, maxLength, maxDepth, depth + 1, maxRewrites, false).map(embrace);
                //XXX is this necessary? Can't seem to hit it in tests.
                /* c8 ignore start */
                if (n.length === 1) {
                    acc = combine(acc, pre + n[0], [''], max, maxLength, dropEmpties && !m.post.length);
                    if (!m.post.length)
                        break;
                    str = m.post;
                    continue;
                }
                /* c8 ignore stop */
            }
            // Values that `combine` is going to drop as empty produce no result, so
            // they must not count against `max` - otherwise `{a,,b}` with `max: 2`
            // would stop at `['a', '']` and yield one result instead of two. Skipping
            // them outright keeps `values` bounded while leaving `max` a bound on
            // *kept* results.
            let dropsEmpties = dropEmpties && !m.post.length && !pre;
            for (let d = 0; dropsEmpties && d < acc.length; d++) {
                if (acc[d]) {
                    dropsEmpties = false;
                }
            }
            values = [];
            let valuesLength = 0;
            outer: for (let j = 0; j < n.length; j++) {
                const expanded = expand_(n[j], max, maxLength, maxDepth, depth + 1, maxRewrites, false);
                for (let k = 0; k < expanded.length; k++) {
                    const v = expanded[k];
                    if (dropsEmpties && !v)
                        continue;
                    if (values.length >= max ||
                        valuesLength + v.length > maxLength) {
                        break outer;
                    }
                    values.push(v);
                    valuesLength += v.length;
                }
            }
        }
        acc = combine(acc, pre, values, max, maxLength, dropEmpties && !m.post.length);
        if (!m.post.length)
            break;
        str = m.post;
    }
    return acc;
}
//# sourceMappingURL=index.js.map
;// CONCATENATED MODULE: ./node_modules/@isaacs/nonrecursive-glob-match/dist/esm/numeric-range.js
// One digit, or a class of digits from a to b.
const digit = (a, b) => a === b ?
    { t: 'lit', ch: String(a) }
    : { t: 'class', re: new RegExp(`^[${a}-${b}]$`) };
const prefix = (d, alts) => alts.map(s => [digit(d, d), ...s]);
// The digit strings from a to b, which have the same length.
const fixed = (a, b) => {
    if (!a)
        return [[]];
    let lo = +a[0];
    let hi = +b[0];
    const ra = a.slice(1);
    const rb = b.slice(1);
    if (lo === hi)
        return prefix(lo, fixed(ra, rb));
    const zeros = '0'.repeat(ra.length);
    const nines = '9'.repeat(ra.length);
    const out = [];
    if (ra !== zeros)
        out.push(...prefix(lo++, fixed(ra, nines)));
    const last = rb === nines ? [] : prefix(hi--, fixed(zeros, rb));
    if (lo <= hi) {
        out.push([digit(lo, hi), ...Array.from(ra, () => digit(0, 9))]);
    }
    out.push(...last);
    return out;
};
// The numbers from a to b, where 0 <= a <= b. If width is set, each
// one has leading zeros to make it that many digits.
const nonneg = (a, b, width) => {
    if (width) {
        return fixed(String(a).padStart(width, '0'), String(b).padStart(width, '0'));
    }
    const out = [];
    for (let len = String(a).length; len <= String(b).length; len++) {
        const lo = Math.max(a, len === 1 ? 0 : 10 ** (len - 1));
        const hi = Math.min(b, 10 ** len - 1);
        out.push(...fixed(String(lo), String(hi)));
    }
    return out;
};
/**
 * The strings that the bash brace expansion `{lo..hi}` makes, as
 * the alternatives of an `@(...)` extglob. Each one is a sequence of
 * digits and digit classes, so there are only a few of them, even for
 * a large range.
 *
 * If either end has a leading zero, such as `{01..10}`, each number
 * has leading zeros to make it as long as the longer end, counting a
 * `-` sign. So `{-05..3}` makes `-05` to `-01`, then `000` to `003`.
 *
 * Returns undefined if either end is not a safe integer.
 */
const numericRange = (loStr, hiStr) => {
    let lo = Number(loStr);
    let hi = Number(hiStr);
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi))
        return;
    if (lo > hi)
        [lo, hi] = [hi, lo];
    const padded = /^-?0\d/.test(loStr) || /^-?0\d/.test(hiStr);
    const width = padded ? Math.max(loStr.length, hiStr.length) : 0;
    const out = [];
    if (lo < 0) {
        const neg = nonneg(Math.max(-hi, 1), -lo, width && width - 1);
        out.push(...neg.map(s => [{ t: 'lit', ch: '-' }, ...s]));
    }
    if (hi >= 0)
        out.push(...nonneg(Math.max(lo, 0), hi, width));
    return out;
};
//# sourceMappingURL=numeric-range.js.map
;// CONCATENATED MODULE: ./node_modules/@isaacs/nonrecursive-glob-match/dist/esm/parse-class.js
// translate the various posix character classes into unicode properties
// this works across all unicode locales
// { <posix class>: [<translation>, negated]
const posixClasses = {
    '[:alnum:]': ['\\p{L}\\p{Nl}\\p{Nd}'],
    '[:alpha:]': ['\\p{L}\\p{Nl}'],
    '[:ascii:]': ['\\x' + '00-\\x' + '7f'],
    '[:blank:]': ['\\p{Zs}\\t'],
    '[:cntrl:]': ['\\p{Cc}'],
    '[:digit:]': ['\\p{Nd}'],
    '[:graph:]': ['\\p{Z}\\p{C}', true],
    '[:lower:]': ['\\p{Ll}'],
    '[:print:]': ['\\p{C}', true],
    '[:punct:]': ['\\p{P}\\p{S}'],
    '[:space:]': ['\\p{Z}\\t\\r\\n\\v\\f'],
    '[:upper:]': ['\\p{Lu}'],
    '[:word:]': ['\\p{L}\\p{Nl}\\p{Nd}\\p{Pc}'],
    '[:xdigit:]': ['A-Fa-f0-9'],
};
// only need to escape a few things inside of brace expressions
// escapes: [ \ ] -
const braceEscape = (s) => s.replace(/[[\]\\-]/g, '\\$&');
const noMatch = /$./;
// Takes a glob string at a posix brace expression. Returns a RegExp
// that tests one character, and the number of glob chars consumed.
// If the class is not closed, consumed is 0, and the `[` must be
// treated as a literal character.
// Out of order ranges are removed. If nothing is left, the RegExp
// is `/$./`, and the rest of the glob is consumed, so that the
// whole glob cannot match.
const parseClass = (glob, position, nocase = false, form) => {
    // normalize one class member, if it stays one code point
    const norm = (c) => {
        const n = form ? c.normalize(form) : c;
        return [...n].length === 1 ? n : c;
    };
    const pos = position;
    /* c8 ignore start */
    if (glob.charAt(pos) !== '[') {
        throw new Error('not in a brace expression');
    }
    /* c8 ignore stop */
    const ranges = [];
    const negs = [];
    let i = pos + 1;
    let sawStart = false;
    let escaping = false;
    let negate = false;
    let endPos = pos;
    let rangeStart = '';
    WHILE: while (i < glob.length) {
        const c = String.fromCodePoint(glob.codePointAt(i));
        if ((c === '!' || c === '^') && i === pos + 1) {
            negate = true;
            i++;
            continue;
        }
        if (c === ']' && sawStart && !escaping) {
            endPos = i + 1;
            break;
        }
        sawStart = true;
        if (c === '\\') {
            if (!escaping) {
                escaping = true;
                i++;
                continue;
            }
            // escaped \ char, fall through and treat like normal char
        }
        if (c === '[' && !escaping) {
            // either a posix class, a collation equivalent, or just a [
            for (const [cls, [unip, neg]] of Object.entries(posixClasses)) {
                if (glob.startsWith(cls, i)) {
                    // invalid, [a-[] is fine, but not [a-[:alpha]]
                    if (rangeStart) {
                        return [noMatch, glob.length - pos];
                    }
                    i += cls.length;
                    if (neg)
                        negs.push(unip);
                    else
                        ranges.push(unip);
                    continue WHILE;
                }
            }
        }
        // now it's just a normal character, effectively
        escaping = false;
        const n = norm(c);
        if (rangeStart) {
            // throw this range away if it's not valid, but others
            // can still match.
            if (n.codePointAt(0) > rangeStart.codePointAt(0)) {
                ranges.push(braceEscape(rangeStart) + '-' + braceEscape(n));
            }
            else if (n === rangeStart) {
                ranges.push(braceEscape(n));
            }
            rangeStart = '';
            i += c.length;
            continue;
        }
        // now might be the start of a range.
        // can be either c-d or c-] or c<more...>] or c] at this point
        if (glob.startsWith('-]', i + c.length)) {
            ranges.push(braceEscape(n + '-'));
            i += c.length + 1;
            continue;
        }
        if (glob.startsWith('-', i + c.length)) {
            rangeStart = n;
            i += c.length + 1;
            continue;
        }
        // not the start of a range, just a single character
        ranges.push(braceEscape(n));
        i += c.length;
    }
    if (endPos < i) {
        // didn't see the end of the class, not a valid class,
        // but might still be valid as a literal match.
        return [noMatch, 0];
    }
    // if we got no ranges and no negates, then we have a range that
    // cannot possibly match anything, and that poisons the whole glob
    if (!ranges.length && !negs.length) {
        return [noMatch, glob.length - pos];
    }
    const sranges = '[' + (negate ? '^' : '') + ranges.join('') + ']';
    const snegs = '[' + (negate ? '' : '^') + negs.join('') + ']';
    const comb = '^' +
        (ranges.length && negs.length ? '(' + sranges + '|' + snegs + ')'
            : ranges.length ? sranges
                : snegs);
    return [new RegExp(comb, nocase ? 'iu' : 'u'), endPos - pos];
};
//# sourceMappingURL=parse-class.js.map
;// CONCATENATED MODULE: ./node_modules/@isaacs/nonrecursive-glob-match/dist/esm/index.js


// the end of the pattern, or of a negated sub-pattern
const MATCH = { t: 'match', id: 0 };
const extTypes = '!?+*@';
const lit = (ch) => ({ t: 'lit', ch });
const reEscape = (s) => s.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
// a RegExp that only matches `s`, with unicode case folding
const newFoldRe = (s) => new RegExp(`^${reEscape(s)}$`, 'iu');
// foldRe for one literal char. The same chars are in most patterns,
// so keep them. A RegExp without the `g` or `y` flag has no state to
// share.
const foldCache = new Map();
const foldRe = (ch) => {
    let re = foldCache.get(ch);
    if (!re) {
        re = newFoldRe(ch);
        if (foldCache.size >= 1000)
            foldCache.clear();
        foldCache.set(ch, re);
    }
    return re;
};
const litMatch = (l, c) => {
    if (c === l.ch)
        return true;
    if (!l.re)
        return false;
    const code = c.charCodeAt(0);
    if (code >= 128)
        return l.re.test(c);
    const ascii = (l.ascii ??= new Uint8Array(128));
    ascii[code] ||= l.re.test(c) ? 1 : 2;
    return ascii[code] === 1;
};
const tokenize = (p, nocase, noext, form, mark) => {
    const toks = [];
    for (let i = 0; i < p.length;) {
        const c = String.fromCodePoint(p.codePointAt(i));
        if (mark) {
            // a \ before a range would only escape its first char
            const m = c === '\\' && p.startsWith(mark, i + 1) ? 1 : 0;
            if (m || c === mark) {
                const start = i + m + mark.length;
                const end = p.indexOf(mark, start);
                const r = /^(-?\d+)\.\.(-?\d+)$/.exec(p.slice(start, end));
                const alts = end !== -1 && r && numericRange(r[1], r[2]);
                if (alts) {
                    toks.push({ t: 'ext', type: '@', alts });
                    i = end + mark.length;
                    continue;
                }
            }
        }
        if (c === '\\') {
            // a trailing \ is a literal \
            const e = p.codePointAt(i + 1);
            const ch = e === undefined ? c : String.fromCodePoint(e);
            toks.push(lit(ch));
            i += 1 + ch.length;
            continue;
        }
        if (c === '[') {
            const [re, consumed] = parseClass(p, i, nocase, form);
            if (consumed) {
                toks.push({ t: 'class', re });
                i += consumed;
                continue;
            }
        }
        if (!noext && extTypes.includes(c) && p[i + 1] === '(') {
            toks.push({ t: 'open', type: c });
            i += 2;
            continue;
        }
        toks.push(!noext && c === '|' ? { t: 'bar' }
            : !noext && c === ')' ? { t: 'close' }
                : c === '*' ? { t: 'star' }
                    : c === '?' ? { t: 'any' }
                        : lit(c));
        i += c.length;
    }
    return toks;
};
// map each open token index to the index of its close token
const pair = (toks) => {
    const pairs = new Map();
    const stack = [];
    toks.forEach((tok, i) => {
        if (tok.t === 'open')
            stack.push(i);
        else if (tok.t === 'close' && stack.length)
            pairs.set(stack.pop(), i);
    });
    return pairs;
};
// build the alternatives between start and end. An open token that
// is not closed is never inside a closed extglob, so bar and close
// tokens are only literal at the top level.
const build = (toks, pairs, start, end, top) => {
    let seq = [];
    const alts = [seq];
    for (let i = start; i < end; i++) {
        const tok = toks[i];
        const close = pairs.get(i);
        if (tok.t === 'open' && close !== undefined) {
            const sub = build(toks, pairs, i + 1, close, false);
            seq.push({ t: 'ext', type: tok.type, alts: sub });
            i = close;
        }
        else if (tok.t === 'bar' && !top) {
            alts.push((seq = []));
        }
        else if (tok.t === 'open') {
            seq.push(lit(tok.type), lit('('));
        }
        else if (tok.t === 'bar') {
            seq.push(lit('|'));
        }
        else if (tok.t === 'close') {
            seq.push(lit(')'));
        }
        else {
            seq.push(tok);
        }
    }
    return alts;
};
// normalize each run of literal chars as one string, so that a char
// and the combining marks after it compose (or decompose) together.
// Syntax is already parsed, so a char that normalizes to a syntax
// char (such as full-width `＊` in NFKC) stays a literal.
const normalize = (items, form) => {
    const out = [];
    let run = '';
    const flush = () => {
        for (const ch of run.normalize(form))
            out.push(lit(ch));
        run = '';
    };
    for (const it of items) {
        if (it.t === 'lit') {
            run += it.ch;
            continue;
        }
        flush();
        out.push(it.t === 'ext' ?
            { ...it, alts: it.alts.map(a => normalize(a, form)) }
            : it);
    }
    flush();
    return out;
};
// the start node, and the number of node ids. Ids are dense, from 0
// for the match node.
const compile = (items, nocase) => {
    let id = 1;
    const split = (out) => ({ t: 'split', id: id++, out });
    const seq = (items, next) => items.reduceRight((next, it) => item(it, next), next);
    const item = (it, next) => {
        switch (it.t) {
            case 'lit':
                const re = nocase ? foldRe(it.ch) : undefined;
                return { t: 'lit', id: id++, ch: it.ch, re, next };
            case 'any':
            case 'star':
                return { t: it.t, id: id++, next };
            case 'class':
                return { t: 'class', id: id++, re: it.re, next };
        }
        const alts = (next) => it.alts.map(a => seq(a, next));
        switch (it.type) {
            case '@':
                return split(alts(next));
            case '?':
                return split([next, ...alts(next)]);
            case '!':
                return { t: 'neg', id: id++, sub: split(alts(MATCH)), next };
        }
        // * and +, loop back after each match
        const after = split([]);
        const entry = split(alts(after));
        after.out.push(next, entry);
        return it.type === '*' ? after : entry;
    };
    const start = seq(items, MATCH);
    return [start, id];
};
// one line per node, in the order that a walk from the start
// reaches them. Edges point to node ids. The nodes of a negated
// sub-pattern are indented under their negation.
const show = (start) => {
    const lines = [];
    const seen = new Set();
    const ref = (n) => (n.t === 'match' ? 'match' : String(n.id));
    const walk = (n, indent) => {
        if (n.t === 'match' || seen.has(n))
            return;
        seen.add(n);
        const line = (desc) => lines.push(`${indent}${n.id}: ${desc}`);
        switch (n.t) {
            case 'split':
                line(`split -> ${n.out.map(ref).join(', ')}`);
                for (const o of n.out)
                    walk(o, indent);
                return;
            case 'neg':
                line(`!(${ref(n.sub)}) -> ${ref(n.next)}`);
                walk(n.sub, indent + '  ');
                return walk(n.next, indent);
            case 'lit':
                line(`${JSON.stringify(n.ch)} -> ${ref(n.next)}`);
                break;
            case 'class':
                line(`${n.re} -> ${ref(n.next)}`);
                break;
            default:
                line(`${n.t === 'any' ? '?' : '*'} -> ${ref(n.next)}`);
        }
        walk(n.next, indent);
    };
    walk(start, '');
    return [`start -> ${ref(start)}`, ...lines].join('\n');
};
// The threads at one position in the string. Each node thread is
// only kept once, and runs with the same state are only kept once,
// so that identical threads merge. The match node is not in
// `threads`, because it can not step. It sets `match` instead.
class State {
    // set by the Sim, to mark the nodes that this state has
    gen;
    threads = [];
    match = false;
    runs = [];
    // the sorted ids of the threads, with 0 for a match, once the
    // state is done
    ids = [];
    constructor(gen) {
        this.gen = gen;
    }
    // no threads, so nothing more can match
    get dead() {
        return !this.threads.length && !this.match && !this.runs.length;
    }
}
// true if the two states hold the same threads
const sameState = (a, b) => {
    if (a.ids.length !== b.ids.length)
        return false;
    if (a.runs.length !== b.runs.length)
        return false;
    if (a.ids.some((id, i) => id !== b.ids[i]))
        return false;
    return a.runs.every(r => b.runs.some(o => o.neg === r.neg && sameState(o.state, r.state)));
};
const marks = (size) => ({
    has: new Float64Array(size),
    seen: new Float64Array(size),
    gen: 0,
});
class Sim {
    // `.` and `..` only match literal dots, even with `dot:true`
    dots;
    // the string starts with `.`, and `dot:true` is not set
    dotStart;
    #marks;
    constructor(dots, dotStart, marks) {
        this.dots = dots;
        this.dotStart = dotStart;
        this.#marks = marks;
    }
    state() {
        return new State(++this.#marks.gen);
    }
    // sort the ids of a state, once it has all of its threads
    done(state) {
        state.ids = state.threads.map(n => n.id).sort((a, b) => a - b);
        if (state.match)
            state.ids.unshift(MATCH.id);
        return state;
    }
    // true the first time that the state walks through the node, so
    // that loops in the graph stop
    #visit(state, node) {
        const { seen } = this.#marks;
        if (seen[node.id] === state.gen)
            return false;
        seen[node.id] = state.gen;
        return true;
    }
    #addThread(state, node) {
        const { has } = this.#marks;
        if (has[node.id] === state.gen)
            return false;
        has[node.id] = state.gen;
        state.threads.push(node);
        return true;
    }
    // wildcards only match a leading dot if `dot:true`. In a negated
    // sub-pattern, this does not apply, because the negation itself
    // can not match a leading dot.
    restricted(i, top) {
        return top && (this.dots || (this.dotStart && i === 0));
    }
    add(state, node, i, top) {
        switch (node.t) {
            case 'split':
                if (!this.#visit(state, node))
                    return;
                for (const o of node.out)
                    this.add(state, o, i, top);
                return;
            case 'neg':
                if (!this.#visit(state, node))
                    return;
                const sub = this.state();
                this.add(sub, node.sub, i, false);
                this.done(sub);
                return this.addRun(state, { t: 'run', neg: node, state: sub }, i, top);
            case 'star':
                // a * can not start a dotfile, even if it matches nothing
                if (this.restricted(i, top))
                    return;
                if (this.#addThread(state, node))
                    this.add(state, node.next, i, top);
                return;
            case 'match':
                state.match = true;
                return;
            default:
                this.#addThread(state, node);
        }
    }
    addRun(state, run, i, top) {
        for (const r of state.runs) {
            if (r.neg === run.neg && sameState(r.state, run.state))
                return;
        }
        state.runs.push(run);
        if (!run.state.match) {
            this.add(state, run.neg.next, i, top);
        }
    }
    // the threads after char `c`, at index `i`
    step(state, c, i, top) {
        const next = this.state();
        for (const th of state.threads) {
            switch (th.t) {
                case 'lit':
                    if (litMatch(th, c)) {
                        this.add(next, th.next, i + 1, top);
                    }
                    break;
                case 'any':
                    if (!this.restricted(i, top))
                        this.add(next, th.next, i + 1, top);
                    break;
                case 'class':
                    if (!this.restricted(i, top) && th.re.test(c)) {
                        this.add(next, th.next, i + 1, top);
                    }
                    break;
                case 'star':
                    if (!this.restricted(i, top))
                        this.add(next, th, i + 1, top);
            }
        }
        if (!this.restricted(i, top)) {
            for (const run of state.runs) {
                // a sub-pattern with no threads can not match again, so the
                // run stays the same
                if (run.state.dead) {
                    this.addRun(next, run, i + 1, top);
                    continue;
                }
                const sub = this.step(run.state, c, i, false);
                this.addRun(next, { t: 'run', neg: run.neg, state: sub }, i + 1, top);
            }
        }
        return this.done(next);
    }
}
// A canonical key for the threads in a state. States with the same
// key hold the same threads, so they match the same strings.
const stateKey = (state) => {
    const ids = state.ids.join();
    if (!state.runs.length)
        return ids;
    const runs = state.runs.map(r => `${r.neg.id}(${stateKey(r.state)})`);
    return `${ids}|${runs.sort().join('|')}`;
};
// The cache can hold about this many chars of state keys and
// transitions. When it is full, it is cleared, so that a pattern
// can not use an unbounded amount of memory.
const DFA_BUDGET = 1 << 18;
// A cache of the states that the simulation reaches, built as the
// matcher is used. Each char of a string is then one Map lookup,
// once the states that it leads to are known.
//
// The dot rules only restrict the first char of a dotfile (strings
// that are only `.` or `..` do not use the cache). So a dotfile
// starts at its own state, which takes its first step with the
// restriction, and every other state takes steps without it.
class Dfa {
    #start;
    #states = new Map();
    #size = 0;
    #plain;
    #dotStart;
    #sim;
    #dotSim;
    constructor(start, marks) {
        this.#start = start;
        this.#sim = new Sim(false, false, marks);
        this.#dotSim = new Sim(false, true, marks);
    }
    #make(state) {
        return {
            state,
            match: state.match,
            dead: state.dead,
            next: new Map(),
        };
    }
    #intern(state) {
        const key = stateKey(state);
        const found = this.#states.get(key);
        if (found)
            return found;
        if (this.#size > DFA_BUDGET)
            this.#clear();
        const d = this.#make(state);
        this.#states.set(key, d);
        this.#size += key.length + 1;
        return d;
    }
    #clear() {
        this.#states.clear();
        this.#size = 0;
        this.#plain = undefined;
        this.#dotStart = undefined;
    }
    start(dotStart) {
        if (dotStart) {
            if (this.#dotStart)
                return this.#dotStart;
            const state = this.#dotSim.state();
            this.#dotSim.add(state, this.#start, 0, true);
            return (this.#dotStart = this.#make(this.#dotSim.done(state)));
        }
        if (this.#plain)
            return this.#plain;
        const state = this.#sim.state();
        this.#sim.add(state, this.#start, 0, true);
        return (this.#plain = this.#intern(this.#sim.done(state)));
    }
    // the next state, after a miss in `d.ascii`
    next(d, c) {
        const code = c.charCodeAt(0);
        const found = code < 128 ? undefined : d.next.get(c);
        if (found)
            return found;
        // the dotfile start is not in the cache, so it is never shared
        const n = d === this.#dotStart ?
            this.#intern(this.#dotSim.step(d.state, c, 0, true))
            : this.#intern(this.#sim.step(d.state, c, 1, true));
        if (code < 128) {
            if (!d.ascii) {
                d.ascii = new Array(128);
                this.#size += 128;
            }
            d.ascii[code] = n;
        }
        else {
            d.next.set(c, n);
        }
        this.#size++;
        return n;
    }
}
// the nodes in order, if the graph is a single chain
const linear = (start) => {
    const nodes = [];
    for (let n = start; n.t !== 'match'; n = n.next) {
        if (n.t === 'split' || n.t === 'neg')
            return undefined;
        nodes.push(n);
    }
    return nodes;
};
// Match a chain of nodes. Each node other than `*` matches exactly
// one char, so on a failure it is enough to go back to the last `*`
// and let it match one more char. This takes at most
// nodes.length * chars.length steps.
const testLinear = (nodes, chars, start, end) => {
    let ni = 0;
    let ci = start;
    let starNi = -1;
    let starCi = 0;
    while (ci < end) {
        const n = nodes[ni];
        if (n?.t === 'star') {
            starNi = ni++;
            starCi = ci;
            continue;
        }
        const c = chars[ci];
        if (n &&
            (n.t === 'any' ||
                (n.t === 'lit' && litMatch(n, c)) ||
                (n.t === 'class' && n.re.test(c)))) {
            ni++;
            ci++;
            continue;
        }
        if (starNi === -1)
            return false;
        ni = starNi + 1;
        ci = ++starCi;
    }
    while (nodes[ni]?.t === 'star')
        ni++;
    return ni === nodes.length;
};
// The least and most chars that the items can match. These are only
// bounds: a negation can match a string of any length, so it counts
// as 0 to Infinity.
const lengths = (items) => {
    let min = 0;
    let max = 0;
    for (const it of items) {
        const [lo, hi] = itemLengths(it);
        min += lo;
        max += hi;
    }
    return [min, max];
};
const itemLengths = (it) => {
    if (it.t === 'star')
        return [0, Infinity];
    if (it.t !== 'ext')
        return [1, 1];
    if (it.type === '!')
        return [0, Infinity];
    const alts = it.alts.map(lengths);
    const min = Math.min(...alts.map(a => a[0]));
    const max = Math.max(...alts.map(a => a[1]));
    // a loop of alternatives that only match the empty string is empty
    const loop = max === 0 ? 0 : Infinity;
    return (it.type === '@' ? [min, max]
        : it.type === '?' ? [0, max]
            : it.type === '*' ? [0, loop]
                : [min, loop]);
};
// true if the chars from `start` match the literals
const hasAffix = (lits, chars, start) => {
    for (let j = 0; j < lits.length; j++) {
        if (!litMatch(lits[j], chars[start + j]))
            return false;
    }
    return true;
};
// a `/`, or half of a surrogate pair
const slashOrSurrogate = /[/\ud800-\udfff]/;
const surrogate = /[\ud800-\udfff]/;
// a string can be indexed by code point, unless it has surrogate
// pairs
const codePoints = (s) => surrogate.test(s) ? [...s] : s;
const noSlash = (s) => {
    if (s.includes('/')) {
        throw new Error('can only match a single path portion, got: ' + s);
    }
};
class Matcher {
    pattern;
    options;
    #start;
    // the number of node ids
    #size;
    #marks;
    // the Sim for strings that are only `.` or `..`
    #dotsSim;
    // the string to compare, if the pattern has no magic. With
    // `nocase:true`, the RegExp that folds case is made when it is
    // first used.
    #literal;
    #literalFold = false;
    #literalRe;
    // the nodes between the prefix and suffix, if the graph is a
    // single chain
    #linear;
    // the linear nodes are only `*` and `?`, so the length bounds and
    // the prefix and suffix decide the match
    #wild = false;
    // the least and most chars that a match can have
    #min = 0;
    #max = Infinity;
    // the literals that a match must start and end with. Each one
    // matches exactly one char, and they are distinct items in the
    // pattern, so a string that does not have them can not match.
    #prefix = [];
    #suffix = [];
    // the prefix and suffix as strings, if they do not fold case
    #prefixStr;
    #suffixStr;
    // there is a prefix or suffix to check
    #affix = false;
    #dfa;
    #form;
    constructor(pattern, options = {}) {
        if (pattern.includes('/')) {
            throw new Error('can only match a single path portion, got pattern: ' + pattern);
        }
        this.pattern = pattern;
        this.options = options;
        const { nocase = false, noext = false, normalize: n } = options;
        this.#form = n === true ? 'NFC' : n || undefined;
        // a pattern that is only an empty extglob is a literal string,
        // except for `!()`, which matches any non-empty string
        const literal = /^[?*+@]\(\)$/.test(pattern);
        const toks = tokenize(pattern, nocase, noext || literal, this.#form, options.rangeMark);
        let [items] = build(toks, pair(toks), 0, toks.length, true);
        if (this.#form)
            items = normalize(items, this.#form);
        const [start, size] = compile(items, nocase);
        this.#start = start;
        this.#size = size;
        if (items.every(it => it.t === 'lit')) {
            this.#literal = items.map(it => it.ch).join('');
            this.#literalFold = nocase;
        }
        else {
            const lit = (it) => it.t !== 'lit' ? undefined
                : nocase ? { ch: it.ch, re: foldRe(it.ch) }
                    : { ch: it.ch };
            for (const it of items) {
                const l = lit(it);
                if (!l)
                    break;
                this.#prefix.push(l);
            }
            for (let j = items.length - 1; j >= 0; j--) {
                const l = lit(items[j]);
                if (!l)
                    break;
                this.#suffix.unshift(l);
            }
            this.#affix = !!(this.#prefix.length || this.#suffix.length);
            if (!nocase) {
                this.#prefixStr = this.#prefix.map(l => l.ch).join('');
                this.#suffixStr = this.#suffix.map(l => l.ch).join('');
            }
            this.#linear = linear(this.#start)?.slice(this.#prefix.length, -this.#suffix.length || undefined);
            this.#wild = !!this.#linear?.every(n => n.t === 'star' || n.t === 'any');
            const [min, max] = lengths(items);
            this.#min = min;
            this.#max = max;
        }
    }
    test(s) {
        // The `/` check uses the string as given, so with normalization it
        // is a separate step. Otherwise, one scan finds both a `/` and the
        // surrogate pairs that stop the string being indexed by code point.
        if (this.#form) {
            noSlash(s);
            return this.#test(s.normalize(this.#form));
        }
        if (slashOrSurrogate.test(s)) {
            noSlash(s);
            return this.#test(s, [...s]);
        }
        return this.#test(s, s);
    }
    /**
     * The same as {@link Matcher#test}, but the string is not checked
     * for `/` chars, so the result for a string that has one is not
     * defined. Only use it for a string that is known to be one path
     * portion, such as a part of a path that was split on `/`. It can
     * be faster, because some patterns do not need to look at each char
     * of the string.
     */
    testUnchecked(s) {
        return this.#test(this.#form ? s.normalize(this.#form) : s);
    }
    // Test a string that has no `/`. `chars` indexes it by code point.
    // If it is not given, it is only found if a step needs it.
    #test(s, chars) {
        if (this.#literal !== undefined) {
            return this.#literalFold ?
                (this.#literalRe ??= newFoldRe(this.#literal)).test(s)
                : s === this.#literal;
        }
        // the length check means that the prefix and suffix do not
        // overlap. Without the chars, the length in code points is from
        // half of the UTF-16 length (if each one is a surrogate pair) to
        // all of it, which is often enough to know.
        const min = this.#min;
        const max = this.#max;
        if (chars === undefined) {
            const most = s.length;
            const least = (most + 1) >> 1;
            if (most < min || least > max)
                return false;
            if (least < min || most > max)
                chars = codePoints(s);
        }
        if (chars !== undefined &&
            (chars.length < min || chars.length > max)) {
            return false;
        }
        const prefix = this.#prefix.length;
        if (this.#affix) {
            if (this.#prefixStr !== undefined && this.#suffixStr !== undefined) {
                if (!s.startsWith(this.#prefixStr) ||
                    !s.endsWith(this.#suffixStr)) {
                    return false;
                }
            }
            else {
                chars ??= codePoints(s);
                const end = chars.length - this.#suffix.length;
                if (!hasAffix(this.#prefix, chars, 0) ||
                    !hasAffix(this.#suffix, chars, end)) {
                    return false;
                }
            }
        }
        const dotStart = !this.options.dot && s.startsWith('.');
        if (this.#linear) {
            // `.` and `..` only match literal dots, even with `dot:true`
            if (s === '.' || s === '..')
                return false;
            // only a literal can match the leading dot. A `*` can not
            // start a dotfile, even if it matches nothing.
            if (dotStart && !prefix)
                return false;
            if (this.#wild)
                return true;
            chars ??= codePoints(s);
            const end = chars.length - this.#suffix.length;
            return testLinear(this.#linear, chars, prefix, end);
        }
        chars ??= codePoints(s);
        if (s === '.' || s === '..') {
            this.#marks ??= marks(this.#size);
            const sim = (this.#dotsSim ??= new Sim(true, false, this.#marks));
            const start = sim.state();
            sim.add(start, this.#start, 0, true);
            let state = sim.done(start);
            for (let i = 0; i < chars.length; i++) {
                state = sim.step(state, chars[i], i, true);
            }
            return state.match;
        }
        this.#marks ??= marks(this.#size);
        const dfa = (this.#dfa ??= new Dfa(this.#start, this.#marks));
        let d = dfa.start(dotStart);
        // read char codes from the string, so that a one-char string is
        // only made for a cache miss
        const str = chars === s;
        for (let i = 0; i < chars.length; i++) {
            if (d.dead)
                return false;
            const code = str ? s.charCodeAt(i) : chars[i].charCodeAt(0);
            d = d.ascii?.[code] ?? dfa.next(d, chars[i]);
        }
        return d.match;
    }
    /** a readable listing of the state machine */
    toString() {
        return show(this.#start);
    }
}
//# sourceMappingURL=index.js.map
;// CONCATENATED MODULE: ./node_modules/minimatch/dist/esm/assert-valid-pattern.js
const MAX_PATTERN_LENGTH = 1024 * 64;
const assertValidPattern = (pattern) => {
    if (typeof pattern !== 'string') {
        throw new TypeError('invalid pattern');
    }
    if (pattern.length > MAX_PATTERN_LENGTH) {
        throw new TypeError('pattern is too long');
    }
};
//# sourceMappingURL=assert-valid-pattern.js.map
;// CONCATENATED MODULE: ./node_modules/minimatch/dist/esm/escape.js
/**
 * Escape all magic characters in a glob pattern.
 *
 * If the {@link MinimatchOptions.windowsPathsNoEscape}
 * option is used, then characters are escaped by wrapping in `[]`, because
 * a magic character wrapped in a character class can only be satisfied by
 * that exact character.  In this mode, `\` is _not_ escaped, because it is
 * not interpreted as a magic character, but instead as a path separator.
 *
 * If the {@link MinimatchOptions.magicalBraces} option is used,
 * then braces (`{` and `}`) will be escaped.
 *
 * A leading `#` or `!` is escaped as well, so that the result is never a
 * comment or a negated pattern. In `windowsPathsNoEscape` mode, a leading
 * `!` is written as `@(!)`, because `[!` starts a negated class.
 */
const escape_escape = (s, { windowsPathsNoEscape = false, magicalBraces = false, } = {}) => {
    // don't need to escape +@! because we escape the parens
    // that make those magic, and escaping ! as [!] isn't valid,
    // because [!]] is a valid glob class meaning not ']'.
    // However, at the start of the pattern, '!' negates the pattern and
    // '#' makes it a comment, so the first character is handled below.
    const e = magicalBraces ?
        windowsPathsNoEscape ? s.replace(/[?*()[\]{}]/g, '[$&]')
            : s.replace(/[?*()[\]\\{}]/g, '\\$&')
        : windowsPathsNoEscape ? s.replace(/[?*()[\]]/g, '[$&]')
            : s.replace(/[?*()[\]\\]/g, '\\$&');
    const c = e.charAt(0);
    if (c === '#') {
        return (windowsPathsNoEscape ? '[#]' : '\\#') + e.slice(1);
    }
    if (c === '!') {
        // '[!]' can not be used, because '[!' starts a negated class, and
        // '\' is a path separator in windowsPathsNoEscape mode. '@(!)'
        // matches only '!'. If extglobs are disabled with `noext`, it
        // matches nothing, rather than everything.
        return (windowsPathsNoEscape ? '@(!)' : '\\!') + e.slice(1);
    }
    return e;
};
//# sourceMappingURL=escape.js.map
;// CONCATENATED MODULE: ./node_modules/minimatch/dist/esm/unescape.js
/**
 * Un-escape a string that has been escaped with {@link escape}.
 *
 * If the {@link MinimatchOptions.windowsPathsNoEscape} option is used, then
 * square-bracket escapes are removed, but not backslash escapes.
 *
 * For example, it will turn the string `'[*]'` into `*`, but it will not
 * turn `'\\*'` into `'*'`, because `\` is a path separator in
 * `windowsPathsNoEscape` mode.
 *
 * When `windowsPathsNoEscape` is not set, then both square-bracket escapes and
 * backslash escapes are removed.
 *
 * Slashes (and backslashes in `windowsPathsNoEscape` mode) cannot be escaped
 * or unescaped.
 *
 * When `magicalBraces` is not set, escapes of braces (`{` and `}`) will not be
 * unescaped.
 */
const unescape_unescape = (s, { windowsPathsNoEscape = false, magicalBraces = true, } = {}) => {
    // escape() writes a leading '!' as '@(!)' in windowsPathsNoEscape mode
    if (windowsPathsNoEscape && s.startsWith('@(!)')) {
        return ('!' + unescape_unescape(s.slice(4), { windowsPathsNoEscape, magicalBraces }));
    }
    // Skip backslash escapes while finding bracket escapes, without
    // consuming the character before a bracket (which may close the
    // previous escape).
    if (magicalBraces) {
        return windowsPathsNoEscape ?
            s.replace(/\[([^/\\])\]/g, '$1')
            : s
                .replace(/\\.|\[([^/\\])\]/g, (match, value) => value ?? match)
                .replace(/\\([^/])/g, '$1');
    }
    return windowsPathsNoEscape ?
        s.replace(/\[([^/\\{}])\]/g, '$1')
        : s
            .replace(/\\.|\[([^/\\{}])\]/g, (match, value) => value ?? match)
            .replace(/\\([^/{}])/g, '$1');
};
//# sourceMappingURL=unescape.js.map
;// CONCATENATED MODULE: ./node_modules/minimatch/dist/esm/index.js





const DEFAULT_BRACE_EXPAND_MAX = 100_000;
const DEFAULT_GLOB_STAR_RECURSION_MAX = 200;
// A limit option must be a finite number. Any other value, such as
// null, NaN or Infinity, is the same as undefined.
const limit = (v) => Number.isFinite(v) ? v : undefined;
// avoid the annoying deprecation flag lol
const AWE_KEY = ('allowWindow' + 'sEscape');
const minimatch = (p, pattern, options) => {
    assertValidPattern(pattern);
    // shortcut: comments match nothing.
    if (!options?.nocomment && pattern.charAt(0) === '#') {
        return false;
    }
    return cachedMinimatch(pattern, options).match(p);
};
// The Minimatch objects that minimatch() used most recently, by options
// and then by pattern. When the cache is full, it becomes the old one,
// and the objects used from the old one are moved back to a new one.
// So it keeps 256 to 512 objects.
// The patterns can come from users, so the cache is also bounded by
// the total weight of the objects (see cacheWeight()), and an object
// that is too heavy is never kept. Otherwise a few unique patterns
// with large brace expansions would fill the heap.
let cache = new Map();
let oldCache = new Map();
let cacheSize = 0;
let cacheTotalWeight = 0;
const cacheMax = 256;
const cacheMaxWeight = 1 << 15;
const cacheMaxEntryWeight = 1 << 12;
// About the memory that a compiled object keeps: the pattern and the
// expanded patterns, of which each row in set is made.
const cacheWeight = (mm) => {
    let w = mm.pattern.length;
    for (const s of mm.globSet) {
        w += s.length + 1;
        if (w > cacheMaxEntryWeight)
            break;
    }
    return w;
};
// tsc fails here if a new option is in neither type. Add it to
// optionsKey() too.
const allOptionsKeyed = true;
void allOptionsKeyed;
// 0, 1 or 2 for undefined, falsy or truthy.
const tri = (v) => v === undefined ? 0
    : v ? 2
        : 1;
// The weight of each boolean option's base-3 digit in the key. The
// weights below 24 are for optimizationLevel (1), platform (3) and
// windowsPathsNoEscape (12). tsc fails here if a boolean option is
// not in the list.
const booleanWeights = new Map(Object.keys({
    nobrace: 0,
    nocomment: 0,
    nonegate: 0,
    noglobstar: 0,
    noext: 0,
    nonull: 0,
    partial: 0,
    dot: 0,
    nocase: 0,
    nocaseMagicOnly: 0,
    magicalBraces: 0,
    matchBase: 0,
    flipNegate: 0,
    preserveMultipleSlashes: 0,
    windowsNoMagicRoot: 0,
}).map((k, i) => [k, 24 * 3 ** i]));
// JSON.stringify() only reads own keys, so the key is made from the
// copy that Minimatch gets, which has the inherited keys as its own.
// It writes NaN and Infinity as null, so those get a string with a
// prefix. Each string gets a prefix too, so that it is not equal to
// one of those.
const jsonKey = (o) => JSON.stringify(copyOptions(o), (_, v) => typeof v === 'string' ? 's' + v
    : typeof v === 'number' && !Number.isFinite(v) ? 'n' + v
        : v);
// The cache key for a set of options. It is a number, unless an
// option is set to a value that the number can not show, such as
// normalize or an uncommon platform. Then it is a JSON string.
// The defaults give 0, the same key as no options.
// It only reads the keys that are set, so that the speed does not
// depend on the shape of the options object.
const optionsKey = (o) => {
    let n = 0;
    let wpe = false;
    // inherited keys too, because Minimatch reads them
    // oxlint-disable-next-line guard-for-in
    for (const k in o) {
        const v = o[k];
        switch (k) {
            // the same test as the Minimatch constructor
            case 'windowsPathsNoEscape':
                if (v)
                    wpe = true;
                break;
            case AWE_KEY:
                if (v === false)
                    wpe = true;
                break;
            case 'platform': {
                // the same test as the Minimatch constructor
                const p = v || defaultPlatform;
                if (p === defaultPlatform)
                    break;
                if (p === 'darwin')
                    n += 3;
                else if (p === 'win32')
                    n += 6;
                else if (p === 'linux')
                    n += 9;
                else
                    return jsonKey(o);
                break;
            }
            case 'optimizationLevel':
                // The same tests as Minimatch: 1 when undefined, then >= 2,
                // >= 1, or else 0. The default level 1 adds 0.
                if (v === undefined)
                    break;
                n +=
                    v >= 2 ? 1
                        : v >= 1 ? 0
                            : 2;
                break;
            // the same test as Minimatch: only a finite number is a limit
            case 'braceExpandMax':
                if ((limit(v) ?? DEFAULT_BRACE_EXPAND_MAX) !==
                    DEFAULT_BRACE_EXPAND_MAX) {
                    return jsonKey(o);
                }
                break;
            case 'maxGlobstarRecursion':
                if ((limit(v) ?? DEFAULT_GLOB_STAR_RECURSION_MAX) !==
                    DEFAULT_GLOB_STAR_RECURSION_MAX) {
                    return jsonKey(o);
                }
                break;
            case 'normalize':
                if (v !== undefined)
                    return jsonKey(o);
                break;
            default:
                // unknown keys have no weight
                n += (booleanWeights.get(k) ?? 0) * tri(v);
        }
    }
    return wpe ? n + 12 : n;
};
// A copy, so a later change to the options can not change it. It has
// the inherited keys as its own keys, and no prototype. So Minimatch
// reads from it only the values that optionsKey() read, and a
// `__proto__` key is a plain key.
const copyOptions = (o) => {
    const copy = Object.create(null);
    // oxlint-disable-next-line guard-for-in
    for (const k in o)
        copy[k] = o[k];
    return copy;
};
// Used when there are no options, so that keys inherited from
// Object.prototype are read the same as Minimatch reads them.
const noOptions = {};
const cachedMinimatch = (pattern, options) => {
    options ||= noOptions;
    const key = optionsKey(options);
    let mm = cache.get(key)?.get(pattern);
    if (mm)
        return mm;
    mm =
        oldCache.get(key)?.get(pattern) ??
            new Minimatch(pattern, copyOptions(options));
    const weight = cacheWeight(mm);
    // too big to keep, so it is compiled again each time
    if (weight > cacheMaxEntryWeight)
        return mm;
    if (cacheSize >= cacheMax ||
        cacheTotalWeight + weight > cacheMaxWeight) {
        oldCache = cache;
        cache = new Map();
        cacheSize = 0;
        cacheTotalWeight = 0;
    }
    let byPattern = cache.get(key);
    if (!byPattern)
        cache.set(key, (byPattern = new Map()));
    byPattern.set(pattern, mm);
    cacheSize++;
    cacheTotalWeight += weight;
    return mm;
};
const defaultPlatform = (typeof process === 'object' && process ?
    process.env?.__MINIMATCH_TESTING_PLATFORM__ || process.platform
    // ubq: not measured: tests always run where process exists
    : 'posix');
const esm_path = {
    win32: { sep: '\\' },
    posix: { sep: '/' },
};
const esm_sep = defaultPlatform === 'win32' ? esm_path.win32.sep : esm_path.posix.sep;
minimatch.sep = esm_sep;
const GLOBSTAR = Symbol('globstar **');
minimatch.GLOBSTAR = GLOBSTAR;
const filter = (pattern, options) => {
    let mm;
    return (p) => (mm ??= cachedMinimatch(pattern, options)).match(p);
};
minimatch.filter = filter;
const ext = (a, b = {}) => Object.assign({}, a, b);
const defaults = (def) => {
    if (!def || typeof def !== 'object' || !Object.keys(def).length) {
        return minimatch;
    }
    const orig = minimatch;
    const m = (p, pattern, options = {}) => orig(p, pattern, ext(def, options));
    return Object.assign(m, {
        Minimatch: class Minimatch extends orig.Minimatch {
            constructor(pattern, options = {}) {
                super(pattern, ext(def, options));
            }
            static defaults(options) {
                return orig.defaults(ext(def, options)).Minimatch;
            }
        },
        unescape: (s, options = {}) => orig.unescape(s, ext(def, options)),
        escape: (s, options = {}) => orig.escape(s, ext(def, options)),
        filter: (pattern, options = {}) => orig.filter(pattern, ext(def, options)),
        defaults: (options) => orig.defaults(ext(def, options)),
        braceExpand: (pattern, options = {}) => orig.braceExpand(pattern, ext(def, options)),
        match: (list, pattern, options = {}) => orig.match(list, pattern, ext(def, options)),
        sep: orig.sep,
        GLOBSTAR: GLOBSTAR,
    });
};
minimatch.defaults = defaults;
// Brace expansion:
// a{b,c}d -> abd acd
// a{b,}c -> abc ac
// a{0..3}d -> a0d a1d a2d a3d
// a{b,c{d,e}f}g -> abg acdfg acefg
// a{b,c}d{e,f}g -> abdeg acdeg abdeg abdfg
//
// Invalid sets are not expanded.
// a{2..}b -> a{2..}b
// a{b}c -> a{b}c
const braceExpand = (pattern, options = {}) => {
    assertValidPattern(pattern);
    // Thanks to Yeting Li <https://github.com/yetingli> for
    // improving this regexp to avoid a ReDOS vulnerability.
    if (options.nobrace || !/\{(?:(?!\{).)*\}/.test(pattern)) {
        // shortcut. no need to expand.
        return [pattern];
    }
    // brace-expansion turns each escaped backslash '\\' into a single '\',
    // which then escapes the next character instead, and can turn an
    // escaped magic character (for example '\\\*') into a live one.
    // Double every pair, so an escaped backslash comes back out still
    // escaped. The parity of each run of backslashes is unchanged.
    let p = pattern.replace(/\\\\/g, '\\\\\\\\');
    // brace-expansion does not know about [...] classes. In
    // windowsPathsNoEscape mode, escape() writes a literal brace as '[{]'
    // or '[}]'. Escape the brace for brace-expansion, which removes that
    // backslash again, leaving '[{]' or '[}]'.
    if (options.windowsPathsNoEscape || options[AWE_KEY] === false) {
        p = p.replace(/\[([{}])\]/g, '[\\$1]');
    }
    return expand(p, { max: limit(options.braceExpandMax) });
};
minimatch.braceExpand = braceExpand;
// A numeric range with at least this many values is matched as one
// pattern portion, rather than expanded. For a glob walk, that is
// one directory read, in place of a stat for each value.
const RANGE_MIN = 100;
// a {lo..hi} range that is not escaped, and not a ${...} variable
const rangeRe = /(?<![\\$])\{(-?\d+)\.\.(-?\d+)\}/g;
// true if a range mark in this portion is inside a `!(...)`,
// `*(...)` or `+(...)` extglob. Those repeat or negate their
// contents, so one Matcher for the whole range does not match the
// same strings as the union of one pattern per value. For example,
// `*({1..100})` would match `510` as `5` then `10`, and `!({1..100})`
// would not match `5`, but every expanded pattern except `!(5)` does.
// `@(...)` and `?(...)` are fine: they pick one value at most.
const inRepeatOrNegExt = (portion, mark) => {
    const stack = [];
    for (let i = 0; i < portion.length; i++) {
        const c = portion.charAt(i);
        if (c === '\\') {
            i++;
        }
        else if (c === mark) {
            if (stack.some(t => t !== '@' && t !== '?'))
                return true;
        }
        else if (portion.charAt(i + 1) === '(' && '!?+*@'.includes(c)) {
            stack.push(c);
            i++;
        }
        else if (c === ')') {
            stack.pop();
        }
    }
    return false;
};
const match = (list, pattern, options = {}) => {
    const mm = new Minimatch(pattern, options);
    list = list.filter(f => mm.match(f));
    if (mm.options.nonull && !list.length) {
        list.push(pattern);
    }
    return list;
};
minimatch.match = match;
const globMagic = /[?*]|[+@!]\(.*?\)|\[|\]/;
// Index of the `]` that closes the class that starts at `start`,
// or -1 if it is not closed. Posix classes such as `[:alpha:]` are
// not skipped, so this can find a `]` before the real end. That
// only makes a class look less like a literal.
const classEnd = (pattern, start) => {
    let i = start + 1;
    if (pattern.charAt(i) === '!' || pattern.charAt(i) === '^')
        i++;
    let sawStart = false;
    for (; i < pattern.length; i++) {
        const c = pattern.charAt(i);
        if (c === ']' && sawStart)
            return i;
        sawStart = true;
        if (c === '\\')
            i++;
    }
    return -1;
};
// If a path portion pattern has no magic, return the string it
// matches. Otherwise, return undefined. This can report magic for
// a pattern that is in fact literal (eg, `[]`), but never the
// reverse, so a string result is always safe to compare directly.
const literal = (pattern, noext) => {
    if (!noext && (pattern === '+()' || pattern === '@()'))
        return pattern;
    let lit = '';
    for (let i = 0; i < pattern.length; i++) {
        const c = pattern.charAt(i);
        if (c === '\\') {
            // a trailing \ is a literal \
            lit += pattern.charAt(++i) || c;
        }
        else if (c === '*' || c === '?') {
            return undefined;
        }
        else if (c === '[') {
            const close = classEnd(pattern, i);
            if (close === -1) {
                // not closed, so the [ is a literal
                lit += c;
                continue;
            }
            // a class of one char, such as `[*]` or `[\b]`, is a literal
            let body = pattern.slice(i + 1, close);
            if (body.startsWith('\\'))
                body = body.slice(1);
            if ([...body].length !== 1 || '!^'.includes(pattern.charAt(i + 1))) {
                return undefined;
            }
            lit += body;
            i = close;
        }
        else if (!noext &&
            '+@!'.includes(c) &&
            pattern.charAt(i + 1) === '(' &&
            pattern.includes(')', i + 2)) {
            return undefined;
        }
        else {
            lit += c;
        }
    }
    return lit;
};
// The matching engine compiles and walks extglobs recursively, so a
// path portion with very many extglobs (nested, such as `*(*(*(a)))`,
// or in a row, such as `?(a)?(a)?(a)`) can exhaust the call stack.
// Portions with more than this many extglobs are rejected.
const MAX_EXTGLOBS = 256;
// The number of extglob openers, such as `*(`, in a path portion
// pattern. Chars in a class are counted too, so this can be more than
// the number of extglobs, but never less.
const extglobCount = (pattern) => {
    let n = 0;
    for (let i = 0; i < pattern.length - 1; i++) {
        const c = pattern.charAt(i);
        if (c === '\\') {
            i++;
        }
        else if ('+@!?*'.includes(c) && pattern.charAt(i + 1) === '(') {
            n++;
            i++;
        }
    }
    return n;
};
const assertValidExtglobs = (pattern) => {
    if (extglobCount(pattern) > MAX_EXTGLOBS) {
        throw new TypeError('pattern has too many extglobs');
    }
};
// True if the portion pattern has the same meaning as an alternative
// inside `@(...)`. It must not have a `|` or `)` that is not in a
// closed extglob (those are literal at the top level), an extglob
// that is not closed (the `)` of the `@(...)` would close it), a
// trailing `\` (it would escape the next `|`), or a `[` that is not
// closed (a `]` in a later alternative could close it). A pattern
// that is only an empty extglob, such as `?()`, is literal on its
// own, but not in `@(...)`. Posix classes such as `[:alpha:]` can
// hide a `]` from classEnd, so patterns with them are not merged.
const extSafe = (pattern) => {
    if (/^[?*+@]\(\)$/.test(pattern) || pattern.includes('[:'))
        return false;
    let depth = 0;
    for (let i = 0; i < pattern.length; i++) {
        const c = pattern.charAt(i);
        if (c === '\\') {
            if (++i === pattern.length)
                return false;
        }
        else if (c === '[') {
            const close = classEnd(pattern, i);
            // A `]` in a later alternative could close this class.
            if (close === -1)
                return false;
            i = close;
        }
        else if ('+@!?*'.includes(c) && pattern.charAt(i + 1) === '(') {
            depth++;
            i++;
        }
        else if (c === ')') {
            if (!depth--)
                return false;
        }
        else if (c === '|' && !depth) {
            return false;
        }
    }
    return !depth;
};
// The last path that Minimatch#match split, and its parts. A path is
// often tested against many patterns in a row (such as a list of
// ignore patterns), so this saves splitting it again. The parts are
// never changed, so they can be shared.
let lastSplit;
// The last path that Minimatch#match checked before splitting it. If
// the same path is checked again, it is being tested against many
// patterns, so it is split and the parts are kept for the others.
let lastChecked;
// true if a pattern portion that is not ** matches a path portion.
// An empty path portion only matches an empty pattern portion. A path
// portion never has a `/`, so the Matcher does not need to check it.
const portionMatch = (p, f) => typeof p === 'string' ? f === p : f !== '' && p.testUnchecked(f);
// Where the last portion of a row matches in a path: the start of the
// last portion of the path, or of the one before a trailing `/`. -1 if
// it matches neither.
const endIndex = (p, last, lastStart, prev, prevStart) => portionMatch(p, last) ? lastStart
    : prev !== undefined && portionMatch(p, prev) ? prevStart
        : -1;
const isDots = (p) => p === '.' || p === '..';
// a Windows drive letter portion, like `c:`
const isDrive = (p) => typeof p === 'string' && /^[a-z]:$/i.test(p);
// true for the `UNC` portion of a long UNC root, //?/UNC/host/share
const isLongUNC = (p) => typeof p === 'string' && /^unc$/i.test(p);
// The index of the host in a row or split path that starts with a
// Windows UNC root: 2 for `//host/share`, and 4 for
// `//?/UNC/host/share`. Otherwise -1. `//?/c:` is not one.
const uncHost = (p) => {
    if (p[0] !== '' || p[1] !== '')
        return -1;
    const h = p[2] !== '?' ? 2
        : isLongUNC(p[3]) ? 4
            : -1;
    const host = p[h];
    const share = p[h + 1];
    return (h !== -1 &&
        host !== undefined &&
        host !== '' &&
        host !== GLOBSTAR &&
        share !== undefined &&
        share !== '' &&
        share !== GLOBSTAR) ?
        h
        : -1;
};
// true if ** can walk the path portion: not `.` or `..`, and not a
// dotfile unless `dot` is set
const walkable = (p, dot) => !isDots(p) && (dot || !p.startsWith('.'));
// True if a portion of the path from `start` to `end` can not be
// walked by **: one that starts with `.`, or with `dot`, one that is
// `.` or `..`. `start` is the start of a portion, and `end` is the end
// of the path, or just after a separator.
const dotPortion = (f, start, end, dot, sep) => {
    for (let k = start; k < end;) {
        if (f.charCodeAt(k) === 46) {
            if (!dot)
                return true;
            const n = f.charCodeAt(k + 1) === 46 ? k + 2 : k + 1;
            if (n >= end || isSep(f.charCodeAt(n), sep))
                return true;
        }
        // the start of the next portion, after any run of separators
        const s = nextSep(f, k, sep);
        if (s === -1)
            return false;
        k = s + 1;
        while (k < end && isSep(f.charCodeAt(k), sep))
            k++;
    }
    return false;
};
const isSep = (c, sep) => sep === '/' ? c === 47
    : sep === '\\' ? c === 92
        : c === 47 || c === 92;
// the index of the first separator at or after `from`, or -1
const nextSep = (f, from, sep) => {
    if (sep !== 'both')
        return f.indexOf(sep, from);
    const s = f.indexOf('/', from);
    const b = f.indexOf('\\', from);
    return (s === -1 ? b
        : b === -1 ? s
            : Math.min(s, b));
};
// the index of the last separator at or before `from`, or -1
const lastSep = (f, from, sep) => sep !== 'both' ?
    f.lastIndexOf(sep, from)
    : Math.max(f.lastIndexOf('/', from), f.lastIndexOf('\\', from));
// What parse() returns in place of a Matcher while make() builds and
// merges the rows. Most of the Matchers in rows that are merged would
// never be used, so they are only made for the rows that are left.
const PENDING = {};
class Minimatch {
    options;
    set;
    pattern;
    windowsPathsNoEscape;
    nonegate;
    negate;
    comment;
    empty;
    preserveMultipleSlashes;
    partial;
    globSet;
    globParts;
    nocase;
    isWindows;
    platform;
    windowsNoMagicRoot;
    maxGlobstarRecursion;
    // the path can be checked against the last portion, and the string
    // portions, of each row before it is split. See #canMatch.
    #endCheck;
    #literalCheck;
    // level 2 resolves `.` and `..` portions in the path
    #level2;
    // the unicode normalization form, if any
    #form;
    // the string portions of each row in the set
    #literals = [];
    // the rows that #canMatch can match without splitting the path
    #shapes = [];
    // the rows whose last portion can be checked against the path's
    #endRows = [];
    // brace expansion can make the same portion in many rows, so they
    // share one Matcher, and the states that it caches
    #matchers = new Map();
    // parse() returns PENDING in place of a Matcher
    #pending = false;
    // the char that marks numeric ranges in globSet, if any
    #rangeMark;
    // the GlobstarParts of each pattern row, by start index and partial
    #globstarParts = new WeakMap();
    constructor(pattern, options = {}) {
        assertValidPattern(pattern);
        options = options || {};
        this.options = options;
        this.maxGlobstarRecursion =
            limit(options.maxGlobstarRecursion) ??
                DEFAULT_GLOB_STAR_RECURSION_MAX;
        this.pattern = pattern;
        this.platform = options.platform || defaultPlatform;
        this.isWindows = this.platform === 'win32';
        this.windowsPathsNoEscape =
            !!options.windowsPathsNoEscape || options[AWE_KEY] === false;
        if (this.windowsPathsNoEscape) {
            this.pattern = this.pattern.replace(/\\/g, '/');
        }
        this.preserveMultipleSlashes = !!options.preserveMultipleSlashes;
        this.negate = false;
        this.nonegate = !!options.nonegate;
        this.comment = false;
        this.empty = false;
        this.partial = !!options.partial;
        this.nocase = !!this.options.nocase;
        this.windowsNoMagicRoot =
            options.windowsNoMagicRoot !== undefined ?
                options.windowsNoMagicRoot
                : !!(this.isWindows && this.nocase);
        this.globSet = [];
        this.globParts = [];
        this.set = [];
        this.#endCheck = !this.preserveMultipleSlashes;
        this.#level2 = (options.optimizationLevel ?? 1) >= 2;
        const n = options.normalize;
        this.#form = n === true ? 'NFC' : n || undefined;
        // make the set of Matchers etc.
        this.make();
        // On Windows, the portions of a row up to its drive letter or UNC
        // share are skipped or compared without case, if the path has one
        // too. So the checks only use the portions after it.
        const drives = this.set.map(row => this.#rootIndex(row));
        this.#endRows = this.set.map((row, r) => this.#endCheck && row.length - 1 > drives[r]);
        // with the end check, the last portion is already checked
        this.#literals = this.set.map((row, r) => {
            const end = this.#endRows[r] ? row.length - 1 : row.length;
            const lits = row
                .slice(drives[r] + 1, end)
                .filter((p) => typeof p === 'string' && !!p);
            return [...new Set(lits)];
        });
        this.#literalCheck = this.#literals.some(l => l.length);
        this.#shapes = this.set.map((row, r) => {
            const [p0, p1, p2] = row;
            if (this.#endRows[r] && row.length === 2) {
                if (p0 === GLOBSTAR && p1 !== GLOBSTAR)
                    return 'tail';
            }
            // the basename of a path that is split on / is its last portion,
            // or the one before a trailing /, the same as the end check
            if (this.#endRows[r] &&
                options.matchBase &&
                row.length === 1 &&
                p0 !== GLOBSTAR &&
                p0 !== '') {
                return 'base';
            }
            // the portion must not be a root, or '', which can be a
            // different portion on Windows (where //x paths get an extra '')
            if (!this.#endCheck || drives[r] !== -1)
                return undefined;
            if (row.length === 3 &&
                p0 === GLOBSTAR &&
                p2 === GLOBSTAR &&
                p1 !== GLOBSTAR &&
                p1 !== '' &&
                // the portion between is only matched below this limit
                this.maxGlobstarRecursion > 0) {
                return 'mid';
            }
            if (row.length === 2 &&
                p1 === GLOBSTAR &&
                p0 !== GLOBSTAR &&
                p0 !== '') {
                return 'head';
            }
            return undefined;
        });
    }
    // a string portion of a pattern, normalized if the option is set
    #norm(p) {
        return this.#form ? p.normalize(this.#form) : p;
    }
    // On Windows, the index of the last root portion of a row, as
    // #matchRow finds it: 0 for `c:/...`, 3 for `//?/c:/...` and
    // `//host/share/...`, and 5 for `//?/UNC/host/share/...`. Otherwise
    // -1.
    #rootIndex(row) {
        if (!this.isWindows)
            return -1;
        if (isDrive(row[0]))
            return 0;
        const uncDrive = row[0] === '' && row[1] === '' && row[2] === '?' && isDrive(row[3]);
        if (uncDrive)
            return 3;
        const h = uncHost(row);
        return h === -1 ? -1 : h + 1;
    }
    hasMagic() {
        if (this.options.magicalBraces && this.set.length > 1) {
            return true;
        }
        for (const pattern of this.set) {
            for (const part of pattern) {
                if (typeof part !== 'string')
                    return true;
            }
        }
        return false;
    }
    make() {
        const pattern = this.pattern;
        const options = this.options;
        // empty patterns and comments match nothing.
        if (!options.nocomment && pattern.charAt(0) === '#') {
            this.comment = true;
            return;
        }
        if (!pattern) {
            this.empty = true;
            return;
        }
        // step 1: figure out negation, etc.
        this.parseNegate();
        // step 2: expand braces
        this.globSet = [...new Set(this.#expandBraces())];
        // step 3: now we have a set, so turn each one into a series of
        // path-portion matching patterns.
        // These will be Matchers, except in the case of "**", which is
        // set to the GLOBSTAR object for globstar behavior,
        // and will not contain any / characters
        //
        // First, we preprocess to make the glob pattern sets a bit simpler
        // and deduped.  There are some perf-killing patterns that can cause
        // problems with a glob walk, but we can simplify them down a bit.
        const rawGlobParts = this.globSet.map(s => this.#slashSplit(s));
        this.globParts = this.preprocess(rawGlobParts);
        // glob --> Matchers
        this.#pending = true;
        let set = this.globParts.map((s, _, __) => {
            if (this.isWindows && this.windowsNoMagicRoot) {
                // check if it's a drive or unc path. The root of a long UNC
                // path, //?/UNC/host/share, is 6 portions.
                const n = s[2] === '?' && isLongUNC(s[3]) ? 6 : 4;
                const isUNC = s[0] === '' &&
                    s[1] === '' &&
                    (s[2] === '?' || !globMagic.test(s[2])) &&
                    s.slice(3, n).every(p => !globMagic.test(p));
                const isDrive = /^[a-z]:/i.test(s[0]);
                if (isUNC) {
                    return [
                        ...s.slice(0, n).map(p => this.#norm(p)),
                        ...s.slice(n).map(ss => this.parse(ss)),
                    ];
                }
                else if (isDrive) {
                    return [
                        this.#norm(s[0]),
                        ...s.slice(1).map(ss => this.parse(ss)),
                    ];
                }
            }
            return s.map(ss => this.parse(ss));
        });
        // filter out everything that didn't compile properly.
        this.set = set.filter(s => s.indexOf(false) === -1);
        // do not treat the ? in UNC paths as magic
        if (this.isWindows) {
            for (let i = 0; i < this.set.length; i++) {
                const p = this.set[i];
                if (p[0] === '' &&
                    p[1] === '' &&
                    this.globParts[i][2] === '?' &&
                    (isDrive(p[3]) || isLongUNC(this.globParts[i][3]))) {
                    if (isLongUNC(this.globParts[i][3]))
                        p[3] = 'UNC';
                    p[2] = '?';
                }
            }
        }
        // with noext, `@(...)` would be literal
        if (!options.noext)
            this.mergeRows();
        this.#pending = false;
        this.set.forEach((row, i) => {
            for (let k = 0; k < row.length; k++) {
                if (row[k] === PENDING) {
                    row[k] = this.parse(this.globParts[i][k]);
                }
            }
        });
    }
    // Merge rows that only differ in one portion, where each of them
    // is a Matcher, into one row that matches any of them with
    // `@(a|b|...)`. Then a path is only walked once for all of them,
    // for example with `**/*.{js,ts}`.
    mergeRows() {
        let merged = true;
        while (merged) {
            merged = false;
            // a single row cannot be merged with anything
            if (this.set.length < 2)
                return;
            let keys = this.#mergeKeys();
            const len = Math.max(0, ...this.set.map(r => r.length));
            for (let k = 0; k < len; k++) {
                // the rows that are the same other than at portion k, keyed
                // by the ids of the parts before k and the parts after k,
                // which are at most the number of rows
                const groups = new Map();
                const R = this.set.length + 1;
                this.set.forEach((row, i) => {
                    if (!(row[k] instanceof Matcher || row[k] === PENDING) ||
                        !extSafe(this.globParts[i][k])) {
                        return;
                    }
                    const { pre, suf } = keys[i];
                    const key = pre[k] * R + suf[k + 1];
                    const g = groups.get(key);
                    if (g)
                        g.push(i);
                    else
                        groups.set(key, [i]);
                });
                const drop = new Set();
                for (const g of groups.values()) {
                    if (g.length < 2)
                        continue;
                    const [first, ...rest] = g;
                    const alts = g.map(i => this.globParts[i][k]);
                    const glob = `@(${alts.join('|')})`;
                    // merging is only an optimization, so leave the rows as they
                    // are if the merged portion would have too many extglobs
                    if (extglobCount(glob) > MAX_EXTGLOBS)
                        continue;
                    this.globParts[first][k] = glob;
                    this.set[first][k] = this.parse(glob);
                    for (const i of rest)
                        drop.add(i);
                }
                if (drop.size) {
                    merged = true;
                    this.set = this.set.filter((_, i) => !drop.has(i));
                    this.globParts = this.globParts.filter((_, i) => !drop.has(i));
                    // every merge drops a row, so this happens at most once per row
                    if (this.set.length < 2)
                        return;
                    keys = this.#mergeKeys();
                }
            }
        }
    }
    // For each row, number ids for its prefixes and suffixes, such that
    // pre[k] identifies parts[0..k) and suf[k] identifies parts[k..n).
    // Two rows are the same other than at portion k exactly when they
    // have the same pre[k] and suf[k + 1]. This is linear in the size of
    // the rows, where joining the whole row for every k was quadratic.
    #mergeKeys() {
        const partIds = new Map();
        const ids = this.globParts.map(parts => parts.map(s => {
            let id = partIds.get(s);
            if (id === undefined)
                partIds.set(s, (id = partIds.size));
            return id;
        }));
        // ids are only compared at the same k, so they are numbered per
        // portion, with 0 for the empty prefix or suffix. Then they are
        // at most the number of rows, and id * P + part id is a safe
        // integer key for any set that fits in memory.
        const P = partIds.size;
        const len = Math.max(0, ...ids.map(r => r.length));
        const keys = ids.map(r => ({
            pre: [0],
            suf: new Array(r.length + 1).fill(0),
        }));
        for (let k = 0; k < len; k++) {
            const m = new Map();
            ids.forEach((r, i) => {
                if (k >= r.length)
                    return;
                const { pre } = keys[i];
                const key = pre[k] * P + r[k];
                let id = m.get(key);
                if (id === undefined)
                    m.set(key, (id = m.size + 1));
                pre.push(id);
            });
        }
        for (let k = len - 1; k >= 0; k--) {
            const m = new Map();
            ids.forEach((r, i) => {
                if (k >= r.length)
                    return;
                const { suf } = keys[i];
                const key = suf[k + 1] * P + r[k];
                let id = m.get(key);
                if (id === undefined)
                    m.set(key, (id = m.size + 1));
                suf[k] = id;
            });
        }
        return keys;
    }
    // various transforms to equivalent pattern sets that are
    // faster to process in a filesystem walk.  The goal is to
    // eliminate what we can, and push all ** patterns as far
    // to the right as possible, even if it increases the number
    // of patterns that we have to process.
    preprocess(globParts) {
        // if we're not in globstar mode, then turn ** into *
        if (this.options.noglobstar) {
            for (const partset of globParts) {
                for (let j = 0; j < partset.length; j++) {
                    if (partset[j] === '**') {
                        partset[j] = '*';
                    }
                }
            }
        }
        const { optimizationLevel = 1 } = this.options;
        if (optimizationLevel >= 2) {
            // aggressive optimization for the purpose of fs walking
            globParts = this.firstPhasePreProcess(globParts);
            globParts = this.secondPhasePreProcess(globParts);
        }
        else if (optimizationLevel >= 1) {
            // just basic optimizations to remove some .. parts
            globParts = this.levelOneOptimize(globParts);
        }
        else {
            // just collapse multiple ** portions into one
            globParts = this.adjascentGlobstarOptimize(globParts);
        }
        return globParts;
    }
    // just get rid of adjascent ** portions
    adjascentGlobstarOptimize(globParts) {
        return globParts.map(parts => {
            let gs = -1;
            while (-1 !== (gs = parts.indexOf('**', gs + 1))) {
                let i = gs;
                while (parts[i + 1] === '**') {
                    i++;
                }
                if (i !== gs) {
                    parts.splice(gs, i - gs);
                }
            }
            return parts;
        });
    }
    // get rid of adjascent ** and resolve .. portions
    levelOneOptimize(globParts) {
        return globParts.map(parts => {
            // .. can not remove the root of a Windows path
            const root = this.#rootIndex(parts) + 1;
            parts = parts.reduce((set, part) => {
                const prev = set[set.length - 1];
                if (part === '**' && prev === '**') {
                    return set;
                }
                if (part === '..') {
                    if (set.length > root &&
                        prev &&
                        prev !== '..' &&
                        prev !== '.' &&
                        prev !== '**') {
                        set.pop();
                        return set;
                    }
                }
                set.push(part);
                return set;
            }, []);
            return parts.length === 0 ? [''] : parts;
        });
    }
    // Check the path against each row before it is split. 'no' if no
    // row can match, so it does not need to be split. 'yes' if a row of
    // `**` and one more portion matches. 'maybe' if it must be split to
    // know. None of this applies with partial, where the path can end
    // before the row does.
    //
    // On Windows, `\` is a separator in the path too, and the portions of
    // a row up to its drive letter or UNC share are not checked (see
    // #rootIndex).
    //
    // Each string portion of a row must be a portion of the path, so the
    // path must contain it. Level 2 can only take portions out of the
    // path, so this is still true then.
    //
    // The last portion of a row must match the last portion of the path,
    // or the one before a trailing `/` (as a/* and a/**/* match a/b/).
    // This does not apply to rows that end in **, rows that end in a
    // root, or preserveMultipleSlashes (which can leave more
    // than one '' at the end). At level 2, it does not apply if that
    // portion is `.` or `..`, which can be
    // resolved away. Level 2 only takes other portions out of the
    // middle of the path.
    //
    // A row of `**/x` then matches if the ** can walk the portions
    // before the one that x matches, the same as #matchGlobstar. At
    // level 2, this is only known if none of them are `.` or `..`, so
    // that the path does not change when it is resolved.
    #canMatch(f) {
        const sep = !this.isWindows || !f.includes('\\') ? '/'
            : f.includes('/') ? 'both'
                : '\\';
        // the portions that f.split(/\/+/) would end with, and where they
        // start in f, found when a row needs them. `ends` is 0 until they
        // are found, then 1, or -1 if they can not be used.
        let ends = this.#endCheck ? 0 : -1;
        let last = '';
        let lastStart = 0;
        let prev;
        let prevStart = 0;
        const dot = !!this.options.dot;
        // A string compare is cheaper than includes(), and a Matcher test
        // costs more, so the cheaper check goes first.
        ROWS: for (let r = 0; r < this.set.length; r++) {
            const row = this.set[r];
            const p = row[row.length - 1];
            let end = ends !== -1 && this.#endRows[r] && p !== GLOBSTAR;
            if (end && ends === 0) {
                const i = lastSep(f, f.length, sep);
                lastStart = i + 1;
                last = f.slice(lastStart);
                if (last === '' && i >= 0) {
                    let j = i;
                    while (j > 0 && isSep(f.charCodeAt(j - 1), sep))
                        j--;
                    prevStart = j === 0 ? 0 : lastSep(f, j - 1, sep) + 1;
                    prev = f.slice(prevStart, j);
                }
                const resolves = this.#level2 &&
                    (isDots(last) ||
                        (last === '' && prev !== undefined && isDots(prev)));
                ends = resolves ? -1 : 1;
                end = !resolves;
            }
            let tailStart = -1;
            if (end && typeof p === 'string') {
                tailStart = endIndex(p, last, lastStart, prev, prevStart);
                if (tailStart === -1)
                    continue;
            }
            if (this.#literalCheck) {
                for (const l of this.#literals[r]) {
                    if (!f.includes(l))
                        continue ROWS;
                }
            }
            if (end && typeof p === 'object') {
                tailStart = endIndex(p, last, lastStart, prev, prevStart);
                if (tailStart === -1)
                    continue;
            }
            const shape = this.#shapes[r];
            if (shape === 'base' && end)
                return 'yes';
            if (shape === 'tail' && end) {
                if (this.#level2 && dotPortion(f, 0, tailStart, true, sep)) {
                    return 'maybe';
                }
                if (!dotPortion(f, 0, tailStart, dot, sep))
                    return 'yes';
                continue;
            }
            if (shape === 'mid' || shape === 'head') {
                const m = this.#walk(f, row, shape === 'head', dot, sep);
                if (m !== 'no')
                    return m;
                continue;
            }
            return 'maybe';
        }
        return 'no';
    }
    // Match a row of a known shape against the split path, the same as
    // #matchGlobstar and #matchGlobStarBodySections do. None of these
    // rows have a drive letter, so they start at the first portion.
    #matchShape(file, row, shape) {
        const dot = !!this.options.dot;
        const n = file.length;
        if (shape === 'head') {
            // x, then at least one portion that ** can walk
            if (n < 2 || !portionMatch(row[0], file[0])) {
                return false;
            }
            for (let i = 1; i < n; i++)
                if (!walkable(file[i], dot))
                    return false;
            return true;
        }
        const x = row[1];
        if (shape === 'tail') {
            // x is the last portion, or the one before a trailing ''
            let t = n - 1;
            if (!portionMatch(x, file[t])) {
                if (file[t] !== '' || n === 1 || !portionMatch(x, file[--t])) {
                    return false;
                }
            }
            for (let i = 0; i < t; i++)
                if (!walkable(file[i], dot))
                    return false;
            return true;
        }
        // mid: the first x that ** can walk to, with a portion after it,
        // and ** can walk all of those
        for (let k = 0; k < n; k++) {
            if (portionMatch(x, file[k]) && k + 1 < n) {
                let i = k + 1;
                while (i < n && walkable(file[i], dot))
                    i++;
                if (i === n)
                    return true;
            }
            if (!walkable(file[k], dot))
                return false;
        }
        return false;
    }
    // Match a row of `**/x/**` or `x/**` against the path, the same as
    // #matchGlobstar and #matchGlobStarBodySections do once it is split.
    // x must match a portion (the first one, for `x/**`), the ** before
    // it must be able to walk the portions before that one, and there
    // must be a portion after it, which the ** after it can walk. At
    // level 2, this is only known if no portion is `.` or `..`.
    #walk(f, row, head, dot, sep) {
        if (this.#level2 && dotPortion(f, 0, f.length, true, sep))
            return 'maybe';
        const x = row[head ? 0 : 1];
        // the last portion has none after it, so it can not be x
        let s = 0;
        for (let e = nextSep(f, s, sep); e !== -1; e = nextSep(f, s, sep)) {
            // the start of the next portion
            let next = e + 1;
            while (next < f.length && isSep(f.charCodeAt(next), sep))
                next++;
            const hit = typeof x === 'string' ?
                e - s === x.length && f.startsWith(x, s)
                : e > s && x.testUnchecked(f.slice(s, e));
            if (hit && !dotPortion(f, next, f.length, dot, sep))
                return 'yes';
            if (head || dotPortion(f, s, next, dot, sep))
                return 'no';
            s = next;
        }
        return 'no';
    }
    // the last split, if it was the same path with the same split
    // settings
    #cachedSplit(f) {
        const last = lastSplit;
        return (last?.f === f &&
            last.isWindows === this.isWindows &&
            last.preserveMultipleSlashes === this.preserveMultipleSlashes &&
            last.normalize === this.#form) ?
            last
            : undefined;
    }
    // split a path for match(), and keep the parts for the next call
    #split(f) {
        const { isWindows, preserveMultipleSlashes } = this;
        // windows: need to use /, not \
        let parts = this.#slashSplit(isWindows ? f.split('\\').join('/') : f);
        // normalize each portion, so that a char that normalizes to `/`
        // does not make a new portion
        const normalize = this.#form;
        if (normalize)
            parts = parts.map(p => p.normalize(normalize));
        lastSplit = {
            f,
            isWindows,
            preserveMultipleSlashes,
            normalize,
            parts,
        };
        return lastSplit;
    }
    // resolve `.` and `..` portions of a path, for level 2
    #levelTwoFileOptimize(file) {
        // work on a copy, so that the cached parts do not change
        const parts = [...file];
        let didSomething = false;
        do {
            didSomething = false;
            // <pre>/<e>/<rest> -> <pre>/<rest>
            if (!this.preserveMultipleSlashes) {
                for (let i = 1; i < parts.length - 1; i++) {
                    const p = parts[i];
                    // don't squeeze out UNC patterns
                    if (i === 1 && p === '' && parts[0] === '')
                        continue;
                    if (p === '.' || p === '') {
                        didSomething = true;
                        parts.splice(i, 1);
                        i--;
                    }
                }
                if (parts[0] === '.' &&
                    parts.length === 2 &&
                    (parts[1] === '.' || parts[1] === '')) {
                    didSomething = true;
                    parts.pop();
                }
            }
            // <pre>/<p>/../<rest> -> <pre>/<rest>
            // .. can not remove the root of a Windows path
            const root = this.#rootIndex(parts) + 1;
            let dd = root;
            while (-1 !== (dd = parts.indexOf('..', dd + 1))) {
                const p = parts[dd - 1];
                if (p && p !== '.' && p !== '..' && p !== '**') {
                    didSomething = true;
                    parts.splice(dd - 1, 2);
                    dd = Math.max(dd - 2, root);
                }
            }
        } while (didSomething);
        return parts.length === 0 ? [''] : parts;
    }
    // First phase: single-pattern processing
    // <pre> is 1 or more portions
    // <rest> is 1 or more portions
    // <p> is any portion other than ., .., '', or **
    // <e> is . or ''
    //
    // **/.. is *brutal* for filesystem walking performance, because
    // it effectively resets the recursive walk each time it occurs,
    // and ** cannot be reduced out by a .. pattern part like a regexp
    // or most strings (other than .., ., and '') can be.
    //
    // <pre>/**/../<p>/<p>/<rest> -> {<pre>/../<p>/<p>/<rest>,<pre>/**/<p>/<p>/<rest>}
    // <pre>/<e>/<rest> -> <pre>/<rest>
    // <pre>/<p>/../<rest> -> <pre>/<rest>
    // **/**/<rest> -> **/<rest>
    //
    // **/*/<rest> -> */**/<rest> <== not valid because ** doesn't follow
    // this WOULD be allowed if ** did follow symlinks, or * didn't
    firstPhasePreProcess(globParts) {
        // each **/.. split doubles the patterns, and adds a copy of the
        // whole pattern. Throw if either gets too large. A partial split
        // would match some paths and not others, depending on which rows
        // the pass reached first.
        const braceExpandMax = limit(this.options.braceExpandMax) ?? DEFAULT_BRACE_EXPAND_MAX;
        let splitCells = 0;
        const maxSplitCells = 1_000_000;
        let didSomething = false;
        do {
            didSomething = false;
            // <pre>/**/../<p>/<p>/<rest> -> {<pre>/../<p>/<p>/<rest>,<pre>/**/<p>/<p>/<rest>}
            for (let parts of globParts) {
                let gs = -1;
                while (-1 !== (gs = parts.indexOf('**', gs + 1))) {
                    let gss = gs;
                    while (parts[gss + 1] === '**') {
                        // <pre>/**/**/<rest> -> <pre>/**/<rest>
                        gss++;
                    }
                    // eg, if gs is 2 and gss is 4, that means we have 3 **
                    // parts, and can remove 2 of them.
                    if (gss > gs) {
                        parts.splice(gs + 1, gss - gs);
                    }
                    let next = parts[gs + 1];
                    const p = parts[gs + 2];
                    const p2 = parts[gs + 3];
                    if (next !== '..')
                        continue;
                    if (!p ||
                        p === '.' ||
                        p === '..' ||
                        !p2 ||
                        p2 === '.' ||
                        p2 === '..') {
                        continue;
                    }
                    // Check before changing parts or allocating the new row.
                    const addedCells = parts.length - 1;
                    if (globParts.length >= braceExpandMax ||
                        splitCells + addedCells > maxSplitCells) {
                        throw new RangeError(`optimizationLevel 2: too many patterns from '**/..'`);
                    }
                    didSomething = true;
                    // edit parts in place, and push the new one
                    parts.splice(gs, 1);
                    const other = parts.slice(0);
                    other[gs] = '**';
                    splitCells += addedCells;
                    globParts.push(other);
                    gs--;
                }
                // <pre>/<e>/<rest> -> <pre>/<rest>
                if (!this.preserveMultipleSlashes) {
                    for (let i = 1; i < parts.length - 1; i++) {
                        const p = parts[i];
                        // don't squeeze out UNC patterns
                        if (i === 1 && p === '' && parts[0] === '')
                            continue;
                        if (p === '.' || p === '') {
                            didSomething = true;
                            parts.splice(i, 1);
                            i--;
                        }
                    }
                    if (parts[0] === '.' &&
                        parts.length === 2 &&
                        (parts[1] === '.' || parts[1] === '')) {
                        didSomething = true;
                        parts.pop();
                    }
                }
                // <pre>/<p>/../<rest> -> <pre>/<rest>
                // .. can not remove the root of a Windows path
                const root = this.#rootIndex(parts) + 1;
                let dd = root;
                while (-1 !== (dd = parts.indexOf('..', dd + 1))) {
                    const p = parts[dd - 1];
                    if (p && p !== '.' && p !== '..' && p !== '**') {
                        didSomething = true;
                        const needDot = dd === 1 && parts[dd + 1] === '**';
                        const splin = needDot ? ['.'] : [];
                        parts.splice(dd - 1, 2, ...splin);
                        if (parts.length === 0)
                            parts.push('');
                        dd = Math.max(dd - 2, root);
                    }
                }
            }
        } while (didSomething);
        return globParts;
    }
    // second phase: multi-pattern dedupes
    // {<pre>/<rest>,<pre>/<rest>} -> <pre>/<rest>
    // {<pre>/*/<rest>,<pre>/<p>/<rest>} -> <pre>/*/<rest>
    secondPhasePreProcess(globParts) {
        const keys = new Set();
        const rows = globParts.filter(parts => {
            const key = parts.join('/');
            if (keys.has(key))
                return false;
            keys.add(key);
            return true;
        });
        // A row is covered by another row that has `*` at some positions,
        // and is the same at all others. Collect each distinct set of `*`
        // positions, then look up each row with `*` put at those positions.
        const stars = new Map();
        for (const parts of rows) {
            const s = [];
            for (let i = 0; i < parts.length; i++) {
                if (parts[i] === '*')
                    s.push(i);
            }
            if (s.length)
                stars.set(s.join(','), s);
        }
        // Each row is checked against each set of `*` positions, so skip
        // this if there are too many. The patterns match the same paths
        // either way.
        if (!stars.size || rows.length * stars.size > 100_000)
            return rows;
        const { dot } = this.options;
        return rows.filter(parts => {
            for (const s of stars.values()) {
                if (s[s.length - 1] >= parts.length)
                    continue;
                const c = [...parts];
                let ok = true;
                let changed = false;
                for (const i of s) {
                    const p = parts[i];
                    if (p === '*')
                        continue;
                    if (!p || p === '**' || (!dot && p.startsWith('.'))) {
                        ok = false;
                        break;
                    }
                    c[i] = '*';
                    changed = true;
                }
                if (ok && changed && keys.has(c.join('/')))
                    return false;
            }
            return true;
        });
    }
    parseNegate() {
        if (this.nonegate)
            return;
        const pattern = this.pattern;
        let negate = false;
        let negateOffset = 0;
        for (let i = 0; i < pattern.length && pattern.charAt(i) === '!'; i++) {
            negate = !negate;
            negateOffset++;
        }
        if (negateOffset)
            this.pattern = pattern.slice(negateOffset);
        this.negate = negate;
    }
    // Match the parts of a path against one row of the set. `resolved`
    // is the parts after level 2 resolves `.` and `..` in them, or the
    // same parts below level 2. Set partial to true to test if, for
    // example, "/a/b" matches the start of "/*/b/*/d". Partial means, if
    // you run out of file before you run out of pattern, then that's
    // fine, as long as all the parts match.
    #matchRow(file, resolved, pattern, partial) {
        let fileStartIndex = 0;
        let patternStartIndex = 0;
        // UNC paths like //?/X:/... can match X:/... and vice versa, and
        // //?/UNC/host/share/... can match //host/share/... and vice versa.
        // Drive letters in absolute drive or unc paths, and the host and
        // share of UNC paths, are always compared case-insensitively.
        const fh = this.isWindows ? uncHost(resolved) : -1;
        const ph = fh === -1 ? -1 : uncHost(pattern);
        if (ph !== -1) {
            const host = pattern[ph];
            const share = pattern[ph + 1];
            if (typeof host !== 'string' || typeof share !== 'string') {
                // a host or share with magic is matched as usual
                fileStartIndex = fh;
                patternStartIndex = ph;
            }
            else if (resolved[fh].toLowerCase() === host.toLowerCase() &&
                resolved[fh + 1].toLowerCase() === share.toLowerCase()) {
                fileStartIndex = fh + 2;
                patternStartIndex = ph + 2;
            }
        }
        else if (this.isWindows) {
            const fileDrive = typeof file[0] === 'string' && /^[a-z]:$/i.test(file[0]);
            const fileUNC = !fileDrive &&
                file[0] === '' &&
                file[1] === '' &&
                file[2] === '?' &&
                /^[a-z]:$/i.test(file[3]);
            const patternDrive = typeof pattern[0] === 'string' && /^[a-z]:$/i.test(pattern[0]);
            const patternUNC = !patternDrive &&
                pattern[0] === '' &&
                pattern[1] === '' &&
                pattern[2] === '?' &&
                typeof pattern[3] === 'string' &&
                /^[a-z]:$/i.test(pattern[3]);
            const fdi = fileUNC ? 3
                : fileDrive ? 0
                    : undefined;
            const pdi = patternUNC ? 3
                : patternDrive ? 0
                    : undefined;
            if (typeof fdi === 'number' && typeof pdi === 'number') {
                const [fd, pd] = [
                    file[fdi],
                    pattern[pdi],
                ];
                // the drives match, so start matching after them
                if (fd.toLowerCase() === pd.toLowerCase()) {
                    patternStartIndex = pdi + 1;
                    fileStartIndex = fdi + 1;
                }
            }
        }
        // the drive letters are found in the parts before level 2 resolves
        // them, and the match uses the resolved parts
        file = resolved;
        if (pattern.includes(GLOBSTAR)) {
            return this.#matchGlobstar(file, pattern, partial, fileStartIndex, patternStartIndex);
        }
        return this.#matchOne(file, pattern, partial, fileStartIndex, patternStartIndex);
    }
    #matchGlobstar(file, pattern, partial, fileIndex, patternIndex) {
        const { head, body, tail, segments } = this.#getGlobstarParts(pattern, partial, patternIndex);
        // check the head, from the current file/pattern index.
        if (head.length) {
            const headEnd = fileIndex + head.length;
            if (!this.#matchOne(file, head, partial, fileIndex, 0, headEnd)) {
                return false;
            }
            fileIndex += head.length;
            patternIndex += head.length;
        }
        // now we know the head matches!
        // if the last portion is not empty, it MUST match the end
        // check the tail
        let fileTailMatch = 0;
        if (tail.length) {
            // if head + tail > file, then we cannot possibly match
            if (tail.length + fileIndex > file.length)
                return false;
            // try to match the tail
            let tailStart = file.length - tail.length;
            if (this.#matchOne(file, tail, partial, tailStart, 0)) {
                fileTailMatch = tail.length;
            }
            else {
                // affordance for stuff like a/**/* matching a/b/
                // if the last file portion is '', and there's more to the pattern
                // then try without the '' bit.
                if (file[file.length - 1] !== '' ||
                    fileIndex + tail.length === file.length) {
                    return false;
                }
                tailStart--;
                if (!this.#matchOne(file, tail, partial, tailStart, 0)) {
                    return false;
                }
                fileTailMatch = tail.length + 1;
            }
        }
        // now we know the tail matches!
        // the middle is zero or more portions wrapped in **, possibly
        // containing more ** sections.
        // so a/**/b/**/c/**/d has become **/b/**/c/**
        // if it's empty, it means a/**/b, just verify we have no bad dots
        // if there's no tail, so it ends on /**, then we must have *something*
        // after the head, or it's not a matc
        if (!body.length) {
            let sawSome = !!fileTailMatch;
            for (let i = fileIndex; i < file.length - fileTailMatch; i++) {
                const f = String(file[i]);
                sawSome = true;
                if (f === '.' ||
                    f === '..' ||
                    (!this.options.dot && f.startsWith('.'))) {
                    return false;
                }
            }
            // in partial mode, we just need to get past all file parts
            return partial || sawSome;
        }
        // now we know that there's one or more body sections, which can
        // be matched anywhere from the 0 index (because the head was pruned)
        // through to the length-fileTailMatch index.
        return !!this.#matchGlobStarBodySections(file, segments, file.length - fileTailMatch, fileIndex, 0, partial, 0, !!fileTailMatch, new Array(segments.length).fill(-1));
    }
    // Split the pattern into head, tail, and middle of ** delimited
    // parts. The tail has to be at the end, and the others just have to
    // be found in order from the head. These only depend on the pattern
    // row, so they are kept for the next path.
    #getGlobstarParts(pattern, partial, patternIndex) {
        let byStart = this.#globstarParts.get(pattern);
        if (!byStart) {
            byStart = [];
            this.#globstarParts.set(pattern, byStart);
        }
        const key = patternIndex * 2 + (partial ? 1 : 0);
        const found = byStart[key];
        if (found)
            return found;
        const firstgs = pattern.indexOf(GLOBSTAR, patternIndex);
        const lastgs = pattern.lastIndexOf(GLOBSTAR);
        const head = pattern.slice(patternIndex, firstgs);
        const body = pattern.slice(firstgs + 1, partial ? undefined : lastgs);
        const tail = partial ? [] : pattern.slice(lastgs + 1);
        // split the body up into sections, and note the number of
        // portions that must come after the start of each one
        const segments = [[[], 0]];
        let current = segments[0];
        let nonGsParts = 0;
        const nonGsPartsSums = [0];
        for (const b of body) {
            if (b === GLOBSTAR) {
                nonGsPartsSums.push(nonGsParts);
                current = [[], 0];
                segments.push(current);
            }
            else {
                current[0].push(b);
                nonGsParts++;
            }
        }
        // the portions in this section and the ones after it
        segments.forEach((b, i) => {
            b[1] = nonGsParts - nonGsPartsSums[i];
        });
        const parts = { head, body, tail, segments };
        byStart[key] = parts;
        return parts;
    }
    // return false for "nope, not matching"
    // return null for "not matching, cannot keep trying"
    #matchGlobStarBodySections(file, 
    // pattern section, and the portions that it and the rest need
    bodySegments, 
    // the end of the file portions that the body can match
    fileLength, fileIndex, bodyIndex, partial, globStarDepth, sawTail, 
    // for each body segment, the last file index that a walk has
    // already tried it at, or -1. A walk from a place does the same no
    // matter how it got there, and it only comes back if it found no
    // match, so a walk that gets to one stops. The walks of a segment
    // only go forward: each walk of the one before it tries it at
    // later places, and starts after the places that walk tried. So
    // the places it was tried at are the ones up to this index.
    tried) {
        // take the first body segment, and walk from fileIndex to its "after"
        // value at the end
        // If it doesn't match at that position, we increment, until we hit
        // that final possible position, and give up.
        // If it does match, then advance and try to rest.
        // If any of them fail we keep walking forward.
        // this is still a bit recursively painful, but it's more constrained
        // than previous implementations, because we never test something that
        // can't possibly be a valid matching condition.
        const bs = bodySegments[bodyIndex];
        if (!bs) {
            // with partial, the body is the rest of the pattern, so it
            // matches if no portions are left, or only the '' of a trailing
            // / (as a/* matches a/b/). A ** at the end walks them as its own
            // empty section.
            if (partial) {
                return (fileIndex >= fileLength ||
                    (fileIndex === fileLength - 1 && file[fileIndex] === ''));
            }
            // just make sure that there's no bad dots before the tail
            for (let i = fileIndex; i < fileLength; i++) {
                sawTail = true;
                const f = file[i];
                if (f === '.' ||
                    f === '..' ||
                    (!this.options.dot && f.startsWith('.'))) {
                    return false;
                }
            }
            return sawTail;
        }
        // have a non-globstar body section to test, up to the last index
        // where it can start
        const [body, need] = bs;
        // with partial, the path can end before the body does
        const after = partial ? fileLength : fileLength - need;
        while (fileIndex <= after) {
            if (fileIndex <= tried[bodyIndex])
                return false;
            tried[bodyIndex] = fileIndex;
            const m = this.#matchOne(file, body, partial, fileIndex, 0, fileIndex + body.length);
            // if limit exceeded, no match. intentional false negative,
            // acceptable break in correctness for security.
            if (m && globStarDepth < this.maxGlobstarRecursion) {
                // match! see if the rest match. if so, we're done!
                const sub = this.#matchGlobStarBodySections(file, bodySegments, fileLength, fileIndex + body.length, bodyIndex + 1, partial, globStarDepth + 1, sawTail, tried);
                if (sub !== false) {
                    return sub;
                }
            }
            // the ** does not walk past the last place the body can start
            if (fileIndex === after)
                break;
            const f = file[fileIndex];
            if (f === '.' ||
                f === '..' ||
                (!this.options.dot && f.startsWith('.'))) {
                return false;
            }
            fileIndex++;
        }
        // walked off. no point continuing
        return partial || null;
    }
    #matchOne(file, pattern, partial, fileIndex, patternIndex, 
    // only match the file portions before this index
    fileEnd = file.length) {
        let fi;
        let pi;
        let pl;
        let fl;
        for (fi = fileIndex,
            pi = patternIndex,
            fl = Math.min(fileEnd, file.length),
            pl = pattern.length; fi < fl && pi < pl; fi++, pi++) {
            let p = pattern[pi];
            let f = file[fi];
            // ubq: not measured: should be impossible
            if (p === false || p === GLOBSTAR) {
                return false;
            }
            // something other than **
            // non-magic patterns just have to match exactly
            // patterns with magic have been turned into Matchers.
            if (!portionMatch(p, f))
                return false;
        }
        // Note: ending in / means that we'll get a final ""
        // at the end of the pattern.  This can only match a
        // corresponding "" at the end of the file.
        // If the file ends in /, then it can only match a
        // a pattern that ends in /, unless the pattern just
        // doesn't have any more for it. But, a/b/ should *not*
        // match "a/b/*", even though * can match "", except in
        // partial mode, where it might simply not be reached yet.
        // However, a/b/ should still satisfy a/*
        // now either we fell off the end of the pattern, or we're done.
        if (fi === fl && pi === pl) {
            // ran out of pattern and filename at the same time.
            // an exact hit!
            return true;
        }
        else if (fi === fl) {
            // ran out of file, but still had pattern left.
            // this is ok if we're doing the match as part of
            // a glob fs traversal.
            return partial;
        }
        else if (pi === pl) {
            // ran out of pattern, still have file left.
            // this is only acceptable if we're on the very last
            // empty segment of a file with a trailing slash.
            // a/* should match a/b/
            return fi === fl - 1 && file[fi] === '';
        }
        else {
            // ubq: not measured: should be unreachable
            throw new Error('wtf?');
        }
    }
    braceExpand() {
        return braceExpand(this.pattern, this.options);
    }
    // Expand braces, except numeric ranges such as {0..999} with at
    // least RANGE_MIN values. Each of those stays in its pattern as
    // `<mark>0..999<mark>`, for the Matcher to test. If a range might
    // be inside a [...] class, expand all of them instead.
    #expandBraces() {
        const { pattern } = this;
        if (this.options.nobrace)
            return this.braceExpand();
        let code = 0xe000;
        while (pattern.includes(String.fromCharCode(code))) {
            if (++code > 0xf8ff)
                return this.braceExpand();
        }
        const mark = String.fromCharCode(code);
        let found = false;
        const marked = pattern.replace(rangeRe, (m, lo, hi) => {
            const a = Number(lo);
            const b = Number(hi);
            if (!Number.isSafeInteger(a) ||
                !Number.isSafeInteger(b) ||
                Math.abs(a - b) + 1 < RANGE_MIN) {
                return m;
            }
            found = true;
            return `${mark}${lo}..${hi}${mark}`;
        });
        if (!found)
            return this.braceExpand();
        const set = braceExpand(marked, this.options);
        for (const p of set) {
            for (const portion of p.split('/')) {
                const c = portion.indexOf('[');
                if (c !== -1 && c < portion.lastIndexOf(mark)) {
                    return this.braceExpand();
                }
                if (!this.options.noext && inRepeatOrNegExt(portion, mark)) {
                    return this.braceExpand();
                }
            }
        }
        this.#rangeMark = mark;
        return set;
    }
    parse(pattern) {
        assertValidPattern(pattern);
        const options = this.options;
        // shortcuts
        if (pattern === '**')
            return GLOBSTAR;
        if (pattern === '')
            return '';
        const { nocase, nocaseMagicOnly, noext = false, dot, normalize, } = options;
        const rangeMark = this.#rangeMark;
        const lit = rangeMark && pattern.includes(rangeMark) ?
            undefined
            : literal(pattern, noext);
        // in nocase mode, a literal with cased chars still needs a
        // Matcher, unless nocaseMagicOnly is set.
        if (lit !== undefined &&
            !(nocase &&
                !nocaseMagicOnly &&
                pattern.toUpperCase() !== pattern.toLowerCase())) {
            return this.#norm(lit);
        }
        if (this.#pending)
            return PENDING;
        let m = this.#matchers.get(pattern);
        if (!m) {
            if (!noext)
                assertValidExtglobs(pattern);
            m = new Matcher(pattern, {
                nocase,
                noext,
                dot,
                normalize,
                ...(rangeMark && { rangeMark }),
            });
            this.#matchers.set(pattern, m);
        }
        return m;
    }
    #slashSplit(p) {
        // if p starts with // on windows, we preserve that
        // so that UNC paths aren't broken.  Otherwise, any number of
        // / characters are coalesced into one, unless
        // preserveMultipleSlashes is set to true.
        if (this.preserveMultipleSlashes) {
            return p.split('/');
        }
        else if (this.isWindows && /^\/\/[^/]+/.test(p)) {
            // add an extra '' for the one we lose
            return ['', ...p.split(/\/+/)];
        }
        else {
            return p.split(/\/+/);
        }
    }
    match(f, partial = this.partial) {
        // short-circuit in the case of busted things.
        // comments, etc.
        if (this.comment) {
            return false;
        }
        if (this.empty) {
            return f === '';
        }
        if (f === '/' && partial) {
            return true;
        }
        const options = this.options;
        // treat the test path as a set of pathparts. If it was not just
        // split or checked, check that it can match before splitting it.
        let split = this.#cachedSplit(f);
        if (!split) {
            // the checks look at the path as given, so not if it is
            // normalized
            if (!partial &&
                !this.#form &&
                (this.#endCheck || this.#literalCheck) &&
                lastChecked !== f) {
                lastChecked = f;
                const can = this.#canMatch(f);
                if (can === 'no')
                    return options.flipNegate ? false : this.negate;
                if (can === 'yes')
                    return options.flipNegate ? true : !this.negate;
            }
            split = this.#split(f);
        }
        const ff = split.parts;
        // the parts after level 2 resolves them, kept for the next pattern
        // that tests the same path
        const resolved = this.#level2 ?
            (split.resolved ??= this.#levelTwoFileOptimize(ff))
            : ff;
        // just ONE of the pattern sets in this.set needs to match
        // in order for it to be valid.  If negating, then just one
        // match means that we have failed.
        // Either way, return on the first hit.
        const set = this.set;
        // Find the basename of the path by looking for the last non-empty segment
        let filename = ff[ff.length - 1];
        if (!filename) {
            for (let i = ff.length - 2; !filename && i >= 0; i--) {
                filename = ff[i];
            }
        }
        for (let r = 0; r < set.length; r++) {
            const pattern = set[r];
            const shape = partial ? undefined : this.#shapes[r];
            // level 2 does not change a path of one portion
            const hit = shape === 'base' ?
                portionMatch(pattern[0], filename)
                : shape ? this.#matchShape(resolved, pattern, shape)
                    : options.matchBase && pattern.length === 1 ?
                        this.#matchRow([filename], [filename], pattern, partial)
                        : this.#matchRow(ff, resolved, pattern, partial);
            if (hit) {
                if (options.flipNegate) {
                    return true;
                }
                return !this.negate;
            }
        }
        // didn't get any hits.  this is success if it's a negative
        // pattern, failure otherwise.
        if (options.flipNegate) {
            return false;
        }
        return this.negate;
    }
    static defaults(def) {
        return minimatch.defaults(def).Minimatch;
    }
}


minimatch.Minimatch = Minimatch;
minimatch.escape = escape_escape;
minimatch.unescape = unescape_unescape;
//# sourceMappingURL=index.js.map
;// CONCATENATED MODULE: ./src/lib/secret-redactor.mjs
// Secret redaction for repo-wide review context (#692 PR-A).
//
// Wiring status (corrected in #2033 — the previous note claiming this module
// was "not yet wired into the review pipeline" was stale). `redactText` is
// called from five places today (verified with `grep -rl redactText src`):
//   - src/lib/repo-context.mjs        (repo-wide context files)
//   - src/lib/review-engine.mjs       (prompt input)
//   - src/lib/plan-review/llm-adjudicator.mjs
//   - src/lib/finding-critic-runner.mjs
//   - src/lib/execution-manifest.mjs  (every string leaf, #2015)
//
// Coverage is pattern-based, therefore INCOMPLETE by construction: a caller
// that records "redaction ran" must not read that as "no secret remains".
// `REDACTION_PATTERN_IDS` names the pattern set that was applied so consumers
// can record *which* categories were searched for rather than a bare boolean.
// Wired into `src/lib/repo-context.mjs` (`redactionPatternIds` on the collect
// result), which `src/lib/local-runner.mjs` surfaces on
// `reviewDebug.repoContextSecurity` (#2033 AC3).
//
// Design notes (see Issue #692 plan):
// - Replacements are *length-independent* (`<REDACTED:category>`) so that
//   suppression fingerprints stay stable when redaction is toggled on/off
//   (interaction with #687 PR-B applySuppressions).
// - High-entropy detection is opt-in by config and runs LAST so that named
//   categories take priority and avoid double-counting.
// - Built-in allowlist substrings protect documentation fixtures in ambiguous
//   patterns, but never override structurally recognizable provider API keys
//   (#2203). Explicit caller allowlists remain an operator-owned exception.
// - DEFAULT_DENY_GLOBS is exported separately so that path-level exclusion
//   can run BEFORE redaction (avoids reading .env / *.pem files at all).



/**
 * Path globs that must be excluded from repo-wide context regardless of
 * user config. Lock files and build artifacts are also denied because they
 * carry no review value but inflate the budget.
 */
const DEFAULT_DENY_GLOBS = Object.freeze([
  '**/.env',
  '**/.env.*',
  '**/.envrc',
  '**/secrets.*',
  '**/credentials.*',
  '**/credentials/**',
  '**/*.pem',
  '**/*.key',
  '**/*.p12',
  '**/*.pfx',
  '**/*.jks',
  '**/*.keystore',
  '**/id_rsa',
  '**/id_dsa',
  '**/id_ecdsa',
  '**/id_ed25519',
  '**/*.lock',
  '**/package-lock.json',
  '**/pnpm-lock.yaml',
  '**/yarn.lock',
  '**/composer.lock',
  '**/Cargo.lock',
  '**/poetry.lock',
  '**/Gemfile.lock',
  '**/dist/**',
  '**/build/**',
  '**/out/**',
  '**/.next/**',
  '**/coverage/**',
  '**/*.min.js',
  '**/*.min.css',
  '**/*.map',
]);

/**
 * Substrings that, when found near a candidate match, mark the match as a
 * documentation example or test placeholder rather than a real secret.
 *
 * `xxxxx` was rejected as too aggressive: legitimate hex / base64 tokens
 * frequently contain runs of repeated characters and would be incorrectly
 * skipped. The high-entropy fallback already protects monotonic strings
 * (entropy below threshold) so the placeholder list is intentionally short.
 */
const ALLOWLIST_TOKENS = Object.freeze([
  'example',
  'dummy',
  'placeholder',
  '<missing>',
  // Common substrings used in test fixtures so they don't get redacted
  // when test files are included in repo-wide context scans (#808 follow-up).
  'test-key',
  'fake-key',
]);

// Only a complete sample value exempts a password or env assignment (#2203).
const ASSIGNMENT_SAMPLES = new Set([...ALLOWLIST_TOKENS, 'example-value']);

const ALLOWLIST_RE = new RegExp(
  ALLOWLIST_TOKENS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
  'i'
);

// Strongly recognizable credential shapes are more reliable than coincidental
// documentation words INSIDE their opaque bytes (including Bearer auth).
// Explicit caller allowlists remain the intentional override. Other patterns
// retain the built-in documentation allowlist to limit false positives.
const STRUCTURED_CREDENTIAL_IDS = new Set([
  'githubToken',
  'openaiKey',
  'anthropicKey',
  'googleApiKey',
  // The Slack/Discord host + webhook path is an explicit credential signal;
  // documentation words inside an opaque URL path must not defeat it.
  'webhookUrl',
  // A quoted 16+ character client/consumer secret assignment is stronger
  // evidence than a generic documentation word inside the value.
  'oauthSecret',
  'bearerToken',
  'awsAccessKey',
  // A credential-bearing URL or 40-character secret assignment remains
  // sensitive even if its opaque bytes include sample words like "example".
  // Explicit user allowlists continue to override these strict formats.
  'urlUserInfo',
  'awsSecretKey',
  'passwordAssignment', // Built-in samples are checked against the captured value.
]);
// Even published AWS documentation tokens are masked by default. A caller
// may explicitly allowlist a known sample, but that choice must not silently
// apply to other structurally recognized credential IDs.

const REPLACEMENT = (category) => `<REDACTED:${category}>`;

/**
 * Resolve the canonical redaction options from effective River Review config.
 *
 * This lives beside redactText so every artifact/debug producer can share the
 * same option derivation without importing the higher-level review engine.
 *
 * @param {object} effectiveConfig merged config
 * @returns {object}
 */
function resolveRedactOptions(effectiveConfig) {
  return {
    allowlist: effectiveConfig?.security?.redact?.allowlist ?? [],
    ...(effectiveConfig?.security?.redact?.entropyThreshold != null
      ? { entropyThreshold: effectiveConfig.security.redact.entropyThreshold }
      : {}),
    ...(effectiveConfig?.security?.redact?.categories?.highEntropy === false
      ? { highEntropy: false }
      : {}),
  };
}

/**
 * Pattern categories. Order matters — more specific / longer alternatives
 * come first so they win over weaker patterns and don't get partly eaten by
 * the high-entropy fallback.
 *
 * Each entry: { id, regex, redact? }. `redact(match, ...groups)` may return a
 * replacement string, or `null` to leave the match untouched (used by the
 * patterns that need a value-shape check the regex cannot express).
 */
const PATTERNS = [
  // GitHub
  { id: 'githubToken', regex: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/g },
  { id: 'githubToken', regex: /\bgithub_pat_[A-Za-z0-9_]{82}\b/g },
  // OpenAI / Anthropic / Google
  { id: 'openaiKey', regex: /\bsk-proj-[A-Za-z0-9_-]{40,}\b/g },
  { id: 'anthropicKey', regex: /\bsk-ant-[A-Za-z0-9_-]{40,}\b/g },
  { id: 'openaiKey', regex: /\bsk-[A-Za-z0-9]{20,}\b/g },
  { id: 'googleApiKey', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  // AWS
  { id: 'awsAccessKey', regex: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g },
  // Long-form private keys (multi-line block)
  {
    id: 'privateKey',
    regex:
      /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED |PGP |)PRIVATE KEY-----[\s\S]*?-----END[^-]*PRIVATE KEY-----/g,
  },
  // Bearer tokens — capture the surrounding "Bearer " keyword to limit FP
  { id: 'bearerToken', regex: /\b[Bb]earer\s+[A-Za-z0-9._~+/=-]{20,}\b/g },
  // Database connection strings
  {
    id: 'databaseUrl',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|mssql):\/\/[^\s'"`<>]+/g,
  },
  // Webhook URLs (Slack / Discord)
  { id: 'webhookUrl', regex: /https:\/\/hooks\.slack\.com\/[A-Z0-9/]+/g },
  {
    id: 'webhookUrl',
    regex: /https:\/\/discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/g,
  },
  // URL userinfo — `scheme://user:pass@host` (#2033). Only the credential span
  // is replaced so the host stays reviewable; a policy `ref` pointing at an
  // internal host is still readable after its basic-auth pair is removed.
  //
  // Runs AFTER databaseUrl so `postgres://u:p@h/db` is still redacted whole.
  // The user half excludes `:` and `/`; the password half excludes `/` but
  // ALLOWS `:` because RFC 3986 permits it inside the password
  // (`alice:hun:ter2@host`). The password half is optional so token-style
  // userinfo (`https://token@host/p`) is covered too. A plain
  // `https://host.example.com:8443/path` still cannot match: there is no `@`
  // before the first `/`.
  {
    id: 'urlUserInfo',
    regex: /\b([A-Za-z][A-Za-z0-9+.-]*):\/\/([^\s:/?#@'"`<>]+)(?::([^\s/?#@'"`<>]+))?@/g,
    redact: (_m, scheme) => `${scheme}://${REPLACEMENT('urlUserInfo')}@`,
  },
];

/**
 * Patterns that are case-insensitive *value-shape* patterns and require an
 * explicit assignment context (key=value). These run after the explicit
 * patterns above so a literal `aws_secret_access_key=...` does not get
 * partially consumed.
 */
const ASSIGNMENT_PATTERNS = [
  // aws_secret_access_key = "..."
  {
    id: 'awsSecretKey',
    regex: /\baws[_-]?secret[_-]?access[_-]?key\s*[:=]\s*['"]?[A-Za-z0-9/+=]{40}['"]?/gi,
  },
  // client_secret = "...", consumer_secret = "..."
  {
    id: 'oauthSecret',
    regex: /\b(?:client|consumer)[_-]?secret\s*[:=]\s*['"][^'"]{16,}['"]/gi,
  },
  // password= / passwd= / pwd= (#2033). ENV_VAR_RE below only sees
  // SCREAMING_CASE names at the start of a line, so lowercase config / YAML /
  // JSON / query-string shapes were passing through untouched.
  //
  // The key is preserved and only the value is masked, so a reviewer still
  // sees that a credential was present. `isCredentialLiteral` is what keeps
  // type annotations (`password: string`) and references
  // (`password = req.body.password`) out — see its own comment.
  //
  // The optional matched quote pair around the key covers JSON
  // (`{"password": "hunter2"}`), the trailing `\b` stops `PWD` from being
  // read as a password key mid-word, and `&` is excluded from the unquoted
  // value class so a query string only loses the one parameter.
  {
    id: 'passwordAssignment',
    regex:
      /(\b(?:const|let|var)[ \t]+)?(["']?)\b(password|passwd|pwd)\b\2(\s*[:=]\s*)("[^"\n]{4,}"|'[^'\n]{4,}'|[^\s'"`,;)\]}&]{4,})/gi,
    redact: (_m, declaration, quote, name, sep, value) => {
      if (NON_SECRET_PWD_NAMES.has(name)) return null;
      // Lowercase pwd is ambiguous: it is used for a password AND for a
      // working-directory setting. Exempt only unquoted absolute paths under
      // conventional workdir roots. Other pwd values still get masked.
      if (isRecognizablePwdWorkingDirectory(name, sep, value)) return null;
      if (!isCredentialLiteral(value, sep, declaration)) return null;
      const valueQuote = value[0];
      const quoted = (valueQuote === '"' || valueQuote === "'") && value.endsWith(valueQuote);
      if (ASSIGNMENT_SAMPLES.has((quoted ? value.slice(1, -1) : value).toLowerCase())) return null;
      const replacement = REPLACEMENT('passwordAssignment');
      return `${declaration ?? ''}${quote}${name}${quote}${sep}${quoted ? valueQuote : ''}${replacement}${quoted ? valueQuote : ''}`;
    },
  },
];

/**
 * Values that follow a `password`-ish key but are NOT a credential. Without
 * this the pattern fires on ordinary source: TypeScript / JSON-schema type
 * annotations, documentation placeholders, and variable references.
 *
 * These are the negative cases pinned by
 * `tests/secret-redactor.test.mjs` ("does not redact password type
 * annotations, references, or placeholders").
 */
const NON_CREDENTIAL_VALUE_RE =
  /^(?:string|number|boolean|any|unknown|never|object|null|undefined|true|false|none|nil|nan|required|optional|text|hidden|password)$/i;
// `req.body.password`, `process.env.PASSWORD`, `user.password` — a dotted
// identifier path is a reference to the value, never the value itself.
const REFERENCE_EXPRESSION_RE = /^[A-Za-z_$][\w$]*(?:\.[\w$]+)+$/;
// A bare identifier written the way source code names things — camelCase
// (`hashedPassword`) or snake_case (`user_password`), letters only. A literal
// credential is not spelled like a symbol, so this shape is a reference to
// one. Deliberately NOT a generic identifier regex: that also covers
// digit-bearing leaked passwords such as hunter2. Bare equals assignments
// may contain literal credentials regardless of spacing. Keep identifiers
// in declarations and colon-style references readable.
const IDENTIFIER_SHAPED_RE =
  /^(?:[A-Za-z][a-z]*(?:[A-Z][a-z]*)+|[A-Za-z_$][A-Za-z_$]*[_$][A-Za-z_$]*)$/;
// Names that match the `pwd` alternative but never hold a password: `PWD` and
// `OLDPWD` are the shell's working directory and appear in every env dump and
// CI log. Case-sensitive — lowercase `pwd = '...'` is still a password key.
const NON_SECRET_PWD_NAMES = new Set(['PWD', 'OLDPWD']);

// A lexical heuristic, not a general "path implies safe" rule: lowercase
// pwd can also be a password key. Only unquoted conventional working-directory
// roots with recognizable directory basenames are exempt (#2203).
const WORKDIR_ROOT_RE = /^\/(?:tmp|home|Users|workspace|workspaces|mnt|var|opt)\//;
const WORKDIR_BASENAME_RE = /\/(?:workdir|workspace|work|repo|project|src|app|build|river-review)$/;
const WORKDIR_PATH_RE = /^\/[A-Za-z0-9._/-]+$/;
// Traversal, dot and empty segments make a pwd= path less trustworthy as a
// working-directory hint; do not exempt them from credential masking.
const WORKDIR_AMBIGUOUS_SEGMENT_RE = /\/\/|\/\.{1,2}(?=\/|$)/;

function isRecognizablePwdWorkingDirectory(name, sep, value) {
  return (
    name === 'pwd' &&
    sep.trim() === '=' &&
    WORKDIR_ROOT_RE.test(value) &&
    WORKDIR_BASENAME_RE.test(value) &&
    WORKDIR_PATH_RE.test(value) &&
    !WORKDIR_AMBIGUOUS_SEGMENT_RE.test(value)
  );
}

function isCredentialLiteral(raw, separator, declaration) {
  const equals = separator.trim() === '=';
  const quoted = /^(["']).*\1$/s.test(raw);
  const value = raw.replace(/^["']/, '').replace(/["']$/, '').trim();
  if (value.length < 4) return false;
  if (NON_CREDENTIAL_VALUE_RE.test(value)) return false;
  // `<your-password>`, `${DB_PASSWORD}`, `{{ password }}`, `*****`
  if (/^[<{]/.test(value) || /^\$\{|^\$[A-Z_][A-Z0-9_]*$|^\*+$/.test(value)) return false;
  if (REFERENCE_EXPRESSION_RE.test(value)) return false;
  // The remaining shapes are only ambiguous when the value is unquoted. A
  // quoted value is a literal by construction, so `"password": "hashedX"`
  // stays redacted while `password: hashedX` in a diff does not.
  if (!quoted) {
    // Colon-style prose such as `password: 8文字以上を推奨します` is common.
    // eslint-disable-next-line no-control-regex
    if (!equals && /[^\x00-\x7f]/.test(value)) return false;
    // `getPassword(` — the value class stops before `)`, so a call site is
    // recognised by the opening paren alone. Redacting it would also leave
    // the stray `)` behind and break the syntax the reviewer is reading.
    // Preserve function-call expressions even when there is no whitespace
    // around '='. A non-identifier literal such as 'P@ss(word1' is different.
    if (value.includes('(') && (!equals || /^[A-Za-z_$][\w$.]*\(/.test(value))) {
      return false;
    }
    if (IDENTIFIER_SHAPED_RE.test(value) && (!equals || (declaration && separator !== '=')))
      return false;
  }
  return true;
}

/**
 * Variable-name based assignment redaction. Only redacts values when the
 * name itself implies a secret, so plain dotenv lines like `PORT=3000` or
 * `LOG_LEVEL=info` are left alone.
 */
// Two-step approach so the regex can capture short and unprefixed names
// (`TOKEN=`, `MY_TOKEN=`, `export TOKEN=`) without exploding the alternation.
// The captured name is then sanity-checked with SENSITIVE_NAME_RE before
// the value is masked, which keeps `PORT=3000` and `LOG_LEVEL=info`
// untouched.
const ENV_VAR_RE = /^[ \t]*(?:export[ \t]+)?([A-Z][A-Z0-9_]*)\s*=\s*(.+)$/gm;
const SENSITIVE_NAME_RE =
  /(?:^|_)(?:TOKEN|SECRET|KEY|PASSWORD|PASSWD|CREDENTIAL|CREDENTIALS|API_KEY|ACCESS_KEY|PRIVATE_KEY)$/;
// A complete first-pass mask should not be counted again as envAssignment.
// Anchoring to the entire value (optionally wrapped by matching quotes) is
// critical: '<REDACTED:...>secret' still needs the env fallback.
// The captured category is verified against THIS invocation's first-pass hits.
const COMPLETE_REDACTED_VALUE_RE = /^(["']?)<REDACTED:([A-Za-z][A-Za-z0-9]*)>\1$/;

/**
 * The pattern set `redactText` applies, as stable category ids (#2033).
 *
 * Exported so a consumer that persists a redaction record can state WHICH
 * categories were searched for instead of a bare `applied: true`, which reads
 * as "exhaustive" and is not. `envAssignment` and `highEntropy` are appended
 * because they are produced by the two non-table passes below.
 */
const REDACTION_PATTERN_IDS = Object.freeze([
  ...new Set([
    ...PATTERNS.map((p) => p.id),
    ...ASSIGNMENT_PATTERNS.map((p) => p.id),
    'envAssignment',
    'highEntropy',
  ]),
]);

const MIN_HIGH_ENTROPY_LENGTH = 24;
const DEFAULT_HIGH_ENTROPY_THRESHOLD = 4.5;
const HIGH_ENTROPY_TOKEN_RE = /[A-Za-z0-9+/=_-]{24,}/g;

/**
 * Shannon entropy in bits per character. Higher = more random.
 * @param {string} s
 */
function shannonEntropy(s) {
  if (!s) return 0;
  const counts = new Map();
  for (const ch of s) counts.set(ch, (counts.get(ch) || 0) + 1);
  const len = s.length;
  let h = 0;
  for (const c of counts.values()) {
    const p = c / len;
    h -= p * Math.log2(p);
  }
  return h;
}

function isAllowlisted(snippet) {
  return ALLOWLIST_RE.test(snippet);
}

/**
 * The capture groups of a `String.prototype.replace` callback, taken from the
 * arguments that follow `match`.
 *
 * `replace` calls back with `(match, ...captures, offset, string)` — and, when
 * the pattern contains ANY named capture group `(?<name>...)`, with a trailing
 * `groups` object as well. Dropping a fixed two-element tail therefore starts
 * handing `offset` to a pattern's `redact` callback as if it were a capture
 * the moment a named group is added to any pattern here (#2038 review). The
 * tail length is decided by the shape of the last argument instead: `string`
 * when there are no named groups, an object when there are.
 *
 * Exported so the contract can be exercised against both argument shapes; it
 * is a `replace` adapter, not part of the redaction API.
 *
 * @param {Array<unknown>} rest the callback arguments after `match`
 * @returns {Array<unknown>} the capture groups only
 */
function extractCaptureGroups(rest) {
  const last = rest[rest.length - 1];
  const tailLength = last !== null && typeof last === 'object' ? 3 : 2;
  return rest.slice(0, -tailLength);
}

/**
 * Redact secrets in a text string.
 *
 * @param {string} text
 * @param {object} [opts]
 * @param {boolean} [opts.highEntropy] enable Shannon-entropy fallback (default true)
 * @param {number} [opts.entropyThreshold] entropy bits/char threshold (default 4.5)
 * @param {string[]} [opts.allowlist] additional substrings that suppress redaction
 * @returns {{ text: string, hits: Array<{ category: string, count: number }> }}
 */
function redactText(text, opts = {}) {
  if (text == null || text === '') return { text: text ?? '', hits: [] };
  const {
    highEntropy = true,
    entropyThreshold = DEFAULT_HIGH_ENTROPY_THRESHOLD,
    allowlist = [],
  } = opts;
  const extraAllow = allowlist.length
    ? new RegExp(allowlist.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i')
    : null;

  const hits = new Map();
  const bump = (category, n = 1) => hits.set(category, (hits.get(category) || 0) + n);
  const skipMatch = (full) => isAllowlisted(full) || (extraAllow ? extraAllow.test(full) : false);

  let out = String(text);
  // Preserve source-vs-generated provenance without re-scanning the entire
  // input once for each environment variable. Caller-owned mask syntax is
  // untrusted, even when another match discovers the same category later.
  const inputMarkers = new Set(out.match(/<REDACTED:[A-Za-z][A-Za-z0-9]*>/g) ?? []);

  for (const { id, regex, redact } of [...PATTERNS, ...ASSIGNMENT_PATTERNS]) {
    out = out.replace(regex, (m, ...groups) => {
      // A database URI with user:password@host has explicit credential
      // syntax. Built-in sample words in the password or host must not
      // suppress its mask. Bare host URLs retain documentation exemptions.
      const credentialBearingDatabaseUrl =
        id === 'databaseUrl' &&
        /^[A-Za-z][A-Za-z0-9+.-]*:\/\/[^/?#\s@]*:[^/?#\s@]+@[^/?#\s@]+/.test(m);
      const exemptFromBuiltInAllowlist =
        STRUCTURED_CREDENTIAL_IDS.has(id) || credentialBearingDatabaseUrl;
      // The first passwordAssignment capture is declaration context, not part
      // of the key/value pair that callers can explicitly allowlist.
      const candidate = id === 'passwordAssignment' && groups[0] ? m.slice(groups[0].length) : m;
      if (exemptFromBuiltInAllowlist ? extraAllow?.test(candidate) : skipMatch(candidate)) return m;
      if (redact) {
        const replaced = redact(m, ...extractCaptureGroups(groups));
        if (replaced == null) return m;
        bump(id);
        return replaced;
      }
      bump(id);
      return REPLACEMENT(id);
    });
  }

  const firstPassCategories = new Set(hits.keys());
  out = out.replace(ENV_VAR_RE, (full, name, value) => {
    if (!SENSITIVE_NAME_RE.test(name) || extraAllow?.test(full)) return full;
    const trimmed = value.trim();
    if (trimmed.length < 8) return full;
    // Built-in exemptions only cover whole values, never names or substrings.
    const quote = trimmed[0];
    const quoted = (quote === '"' || quote === "'") && trimmed.endsWith(quote);
    if (ASSIGNMENT_SAMPLES.has((quoted ? trimmed.slice(1, -1) : trimmed).toLowerCase()))
      return full;
    // Only a category detected by a named pass in THIS invocation can skip
    // another env hit. A marker supplied by the caller is not such evidence.
    // When original text already has the same marker, conservatively mask
    // again rather than mistake attacker-controlled text for provenance.
    const complete = COMPLETE_REDACTED_VALUE_RE.exec(trimmed);
    if (
      complete &&
      firstPassCategories.has(complete[2]) &&
      !inputMarkers.has(REPLACEMENT(complete[2]))
    ) {
      return full;
    }
    bump('envAssignment');
    // Reconstruct so we keep the (optional) `export ` prefix and the exact
    // whitespace around `=`. Slicing `full` up to the start of `value` is
    // safer than rebuilding the line by hand.
    const valueStart = full.length - value.length;
    return full.slice(0, valueStart) + REPLACEMENT('envAssignment');
  });

  if (highEntropy) {
    out = out.replace(HIGH_ENTROPY_TOKEN_RE, (m) => {
      if (m.length < MIN_HIGH_ENTROPY_LENGTH) return m;
      // Built-in sample words are shorter than the minimum token length.
      // Their presence inside a longer token must not bypass entropy checks.
      if (extraAllow?.test(m)) return m;
      // Skip tokens that are still mid-replacement (we already redacted nearby).
      if (m.includes('REDACTED')) return m;
      const h = shannonEntropy(m);
      if (h < entropyThreshold) return m;
      bump('highEntropy');
      return REPLACEMENT('highEntropy');
    });
  }

  return {
    text: out,
    hits: [...hits.entries()].map(([category, count]) => ({ category, count })),
  };
}

/**
 * True when `relPath` should be excluded from repo-wide context.
 * Combines the built-in deny list with caller-supplied additions, then
 * applies an allowlist of explicit "force-include" globs.
 *
 * @param {string} relPath
 * @param {object} [opts]
 * @param {string[]} [opts.extraDenyGlobs]
 * @param {string[]} [opts.allowlist] globs that override deny matches
 * @returns {boolean}
 */
function shouldExcludeForContext(relPath, opts = {}) {
  if (!relPath) return false;
  const { extraDenyGlobs = [], allowlist = [] } = opts;
  const deny = [...DEFAULT_DENY_GLOBS, ...extraDenyGlobs];

  // nocase: case-insensitive so `.ENV`, `Package-Lock.json`, `ID_RSA` etc.
  // are still excluded on case-preserving filesystems.
  const matchOpts = { dot: true, nocase: true, matchBase: false };
  // Allowlist beats deny so users can opt back into specific paths if they
  // truly need them (e.g., a sample .env they want reviewed).
  for (const g of allowlist) {
    if (minimatch(relPath, g, matchOpts)) return false;
  }
  for (const g of deny) {
    if (minimatch(relPath, g, matchOpts)) return true;
  }
  return false;
}

;// CONCATENATED MODULE: ./src/lib/qa-evidence.mjs
// Deterministic validator for QA evidence (ADR-017 D3 / D5).
//
// The SSoT for every rule here is docs/development/qa-evidence-contract.md; section numbers in
// comments (§N) point there. Stages follow §7: stage 0 settles the AC population from host input
// only, stages 1-4 decide whether the evidence is accepted at all, and stage 5 judges each AC.
//
// The judging functions are pure. File access is confined to `resolveQaArtifacts` (§3.5).
// Independence is an injected argument; the production entry point `auditQaEvidence` always
// passes `unknown`, so no AC is verified in the first version (§5 condition 8, §9).












const QA_EVIDENCE_LIMITS = Object.freeze({
  evidenceBytes: 1_048_576,
  depth: 16,
  artifactBytes: 104_857_600,
  artifactTotalBytes: 536_870_912,
});

const PRODUCTION_INDEPENDENCE = 'unknown';

// §12, in table order. `reject` = 全体を拒否, `uncount-all` = 全 AC を数えない,
// `uncount` = 数えない, `record` = 記録のみ.
const QA_REASON_CODES = Object.freeze({
  QA_TARGET_REPOSITORY_INVALID: 'reject',
  QA_TARGET_REVISION_INVALID: 'reject',
  QA_TARGET_AC_EMPTY: 'reject',
  QA_TARGET_AC_ID_INVALID: 'reject',
  QA_TARGET_AC_ID_DUPLICATE: 'reject',
  QA_TARGET_AC_MISSING: 'reject',
  QA_TARGET_AC_UNKNOWN: 'reject',
  QA_TARGET_EXPECTED_MISSING: 'uncount',
  QA_TARGET_EXPECTED_SOURCE_MISSING: 'uncount',
  QA_TARGET_EXPECTED_SOURCE_UNRESOLVED: 'uncount',
  QA_TARGET_EXPECTED_DERIVED: 'uncount',
  QA_TARGET_EXPECTED_REPRODUCED: 'uncount',
  QA_TARGET_EXPECTED_SOURCE_UNTRUSTED: 'uncount',
  QA_TARGET_EXPECTED_MISMATCH: 'uncount',
  QA_TARGET_REVISION_STALE: 'uncount',
  QA_TARGET_REVISION_UNOBSERVED: 'uncount',
  QA_EXECUTION_RUNNER_MISSING: 'uncount-all',
  QA_EXECUTION_COMMAND_MISSING: 'uncount',
  QA_EXECUTION_EXIT_CODE_UNKNOWN: 'uncount',
  QA_EXECUTION_EXIT_CODE_MISMATCH: 'uncount',
  QA_ENVIRONMENT_INCOMPLETE: 'uncount-all',
  QA_VERIFICATION_AC_UNKNOWN: 'reject',
  QA_VERIFICATION_AC_DUPLICATE: 'reject',
  QA_VERIFICATION_AC_MISSING: 'uncount',
  QA_VERIFICATION_STATUS_INVALID: 'reject',
  QA_VERIFICATION_STATUS_MISMATCH: 'reject',
  QA_VERIFICATION_BASIS_MISSING: 'uncount',
  QA_VERIFICATION_ATTEMPTS_EMPTY: 'uncount',
  QA_VERIFICATION_REASON_MISSING: 'record',
  QA_VERIFICATION_ATTEMPTS_UNORDERED: 'reject',
  QA_VERIFICATION_ATTEMPT_INVALID: 'reject',
  QA_VERIFICATION_SUBCASE_ID_INVALID: 'reject',
  QA_VERIFICATION_SUBCASE_STATUS_MISMATCH: 'reject',
  QA_CONTROL_MISSING: 'record',
  QA_CONTROL_PASSED: 'record',
  QA_CONTROL_SAME_REVISION: 'record',
  QA_CONTROL_LOG_UNRESOLVED: 'record',
  QA_VERIFICATION_NOT_PASS: 'uncount',
  QA_VERIFICATION_EXPLORE_ONLY: 'uncount',
  QA_VERIFICATION_ASSERTIONS_MISSING: 'uncount',
  QA_VERIFICATION_FLAKY: 'uncount',
  QA_ARTIFACT_ID_INVALID: 'reject',
  QA_ARTIFACT_REF_UNKNOWN: 'reject',
  QA_ARTIFACT_PATH_REJECTED: 'reject',
  QA_ARTIFACT_HASH_MISMATCH: 'uncount',
  QA_ARTIFACT_UNRESOLVED: 'uncount',
  QA_ARTIFACT_TOO_LARGE: 'uncount',
  QA_AC_POPULATION_UNKNOWN: 'uncount-all',
  QA_INDEPENDENCE_UNKNOWN: 'uncount',
  QA_EVIDENCE_MALFORMED: 'reject',
  QA_EVIDENCE_TOO_LARGE: 'reject',
  QA_EVIDENCE_REDACTION_FAILED: 'reject',
});

// Order of an AC's reasonCodes: stage 0, then §5 conditions 1-8. Field-level codes of §3 sit
// with the condition they defeat.
const AC_REASON_ORDER = Object.freeze([
  'QA_AC_POPULATION_UNKNOWN',
  // 1
  'QA_VERIFICATION_AC_MISSING',
  'QA_VERIFICATION_NOT_PASS',
  // 2
  'QA_VERIFICATION_BASIS_MISSING',
  'QA_VERIFICATION_EXPLORE_ONLY',
  'QA_VERIFICATION_ATTEMPTS_EMPTY',
  'QA_VERIFICATION_ASSERTIONS_MISSING',
  // 3
  'QA_VERIFICATION_FLAKY',
  // 4
  'QA_ARTIFACT_UNRESOLVED',
  'QA_ARTIFACT_HASH_MISMATCH',
  'QA_ARTIFACT_TOO_LARGE',
  'QA_EXECUTION_COMMAND_MISSING',
  'QA_EXECUTION_EXIT_CODE_UNKNOWN',
  'QA_EXECUTION_EXIT_CODE_MISMATCH',
  // 5
  'QA_TARGET_REVISION_STALE',
  'QA_TARGET_REVISION_UNOBSERVED',
  // 6
  'QA_TARGET_EXPECTED_SOURCE_MISSING',
  'QA_TARGET_EXPECTED_SOURCE_UNRESOLVED',
  'QA_TARGET_EXPECTED_DERIVED',
  'QA_TARGET_EXPECTED_REPRODUCED',
  'QA_TARGET_EXPECTED_SOURCE_UNTRUSTED',
  // 7
  'QA_EXECUTION_RUNNER_MISSING',
  'QA_ENVIRONMENT_INCOMPLETE',
  'QA_TARGET_EXPECTED_MISSING',
  'QA_TARGET_EXPECTED_MISMATCH',
  // 8
  'QA_INDEPENDENCE_UNKNOWN',
]);

const RECORD_ORDER = Object.freeze([
  'QA_VERIFICATION_REASON_MISSING',
  'QA_CONTROL_MISSING',
  'QA_CONTROL_PASSED',
  'QA_CONTROL_SAME_REVISION',
  'QA_CONTROL_LOG_UNRESOLVED',
]);
const REJECT_ORDER = Object.freeze(
  Object.keys(QA_REASON_CODES).filter((code) => QA_REASON_CODES[code] === 'reject')
);

const ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;
const COMMIT_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const BASIS_VALUES = new Set(['verified', 'explore']);
const SOURCE_VALUES = new Set(['sourced', 'reproduced', 'derived']);
const NOT_RUN_REASONS = new Set([
  'criteria-ambiguous',
  'environment-unavailable',
  'out-of-scope',
  'execution-failed',
  'requires-human-judgment',
]);
// §3.4.1: worst first.
const STATUS_SEVERITY = Object.freeze({ FAIL: 0, NOT_RUN: 1, SKIP: 2, PASS: 3 });
const STAGE_ONE_KEYWORDS = new Set(['additionalProperties', 'type', 'maxLength', 'maxItems']);

const ordered = (codes, order) => order.filter((code) => codes.has(code));
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const asArray = (value) => (Array.isArray(value) ? value : []);
const lowerHex = (value) => (typeof value === 'string' ? value.toLowerCase() : null);
const isNonBlank = (value) => typeof value === 'string' && value.trim() !== '';

/** §4.2: normalized id, or null when it is not a valid id. */
function normalizeQaId(value) {
  const normalized = nonEmptyNfcString(value);
  return normalized !== null && ID_PATTERN.test(normalized) ? normalized : null;
}

let compiledSchema = null;
function schemaValidator() {
  if (!compiledSchema) {
    const schema = JSON.parse(
      (0,external_node_fs_namespaceObject.readFileSync)(new URL(/* asset import */ __nccwpck_require__(7247), __nccwpck_require__.b), 'utf8')
    );
    const ajv = new _2020({ allErrors: true, strict: true });
    dist(ajv);
    compiledSchema = ajv.compile(schema);
  }
  return compiledSchema;
}

function nestingDepth(root) {
  let max = 0;
  const stack = [[root, 1]];
  while (stack.length) {
    const [value, depth] = stack.pop();
    if (value === null || typeof value !== 'object') continue;
    if (depth > max) max = depth;
    if (max > QA_EVIDENCE_LIMITS.depth) return max;
    for (const child of Object.values(value)) stack.push([child, depth + 1]);
  }
  return max;
}

function pointerSegments(instancePath) {
  if (!instancePath) return [];
  return instancePath
    .slice(1)
    .split('/')
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
}

const ATTEMPT_FIELD =
  /^verification\/\*(?:\/subcases\/\*)?\/attempts\/\*\/(?:startedAt|status|assertions)(?:\/|$)/;
const FIELD_CODES = [
  [/^target\/repository$/, 'QA_TARGET_REPOSITORY_INVALID'],
  [/^target\/subjectRevision$/, 'QA_TARGET_REVISION_INVALID'],
  [/^target\/acceptanceCriteria$/, 'QA_TARGET_AC_EMPTY'],
  [/^target\/acceptanceCriteria\/\*\/id$/, 'QA_TARGET_AC_ID_INVALID'],
  [/^verification\/\*(?:\/subcases\/\*)?\/status$/, 'QA_VERIFICATION_STATUS_INVALID'],
  [/^verification\/\*\/subcases\/\*\/id$/, 'QA_VERIFICATION_SUBCASE_ID_INVALID'],
  [/^artifacts\/refs\/\*\/id$/, 'QA_ARTIFACT_ID_INVALID'],
  [/^artifacts\/refs\/\*\/(?:root|path)$/, 'QA_ARTIFACT_PATH_REJECTED'],
];

function codeForSchemaError(error) {
  if (error.keyword === 'if') return null;
  if (error.keyword === 'maxLength' || error.keyword === 'maxItems') return 'QA_EVIDENCE_TOO_LARGE';
  const segments = pointerSegments(error.instancePath);
  if (error.keyword === 'required') segments.push(error.params.missingProperty);
  const key = segments.map((segment) => (/^\d+$/.test(segment) ? '*' : segment)).join('/');
  if (ATTEMPT_FIELD.test(key) && error.keyword !== 'additionalProperties') {
    return 'QA_VERIFICATION_ATTEMPT_INVALID';
  }
  if (error.keyword === 'type' || error.keyword === 'additionalProperties') {
    return 'QA_EVIDENCE_MALFORMED';
  }
  for (const [pattern, code] of FIELD_CODES) if (pattern.test(key)) return code;
  return 'QA_EVIDENCE_MALFORMED';
}

// §3.5: the code points HFS+ ignores when it compares file names, so a name holding one can still
// open the file without it.
const HFS_IGNORED = /[\u200c-\u200f\u202a-\u202e\u206a-\u206f\ufeff]/g;
const comparablePath = (path) => promotion_candidates_nfc(path.replace(HFS_IGNORED, ''));

/** §3.5: true when the relative artifact path must be rejected before any read. */
function isArtifactPathRejected(path) {
  if (typeof path !== 'string' || path === '') return true;
  const normalized = comparablePath(path);
  if (normalized.startsWith('/') || normalized.includes('\\') || normalized.includes('\0')) {
    return true;
  }
  const segments = normalized.split('/');
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..'))
    return true;
  if (segments.some((segment) => segment.toLowerCase() === '.git')) return true;
  return shouldExcludeForContext(normalized);
}

function defaultRedact(text) {
  const { text: redacted, hits } = redactText(text);
  return { text: redacted, count: hits.reduce((sum, hit) => sum + hit.count, 0) };
}

function redactCopy(value, redact, counter) {
  if (typeof value === 'string') {
    const { text, count } = redact(value);
    counter.count += count;
    return text;
  }
  if (Array.isArray(value)) return value.map((item) => redactCopy(item, redact, counter));
  if (isObject(value)) {
    const copy = {};
    for (const [key, item] of Object.entries(value)) copy[key] = redactCopy(item, redact, counter);
    return copy;
  }
  return value;
}

/**
 * Stage 0 (§4.1): settle the AC population from host input only.
 *
 * @param {{ trusted?: boolean, source?: { path?: string, sha256?: string, approvalRef?: string },
 *   criteria?: Array<{ id: string, required: boolean, expected: string }> } | null | undefined} population
 * @returns {{ determined: boolean, criteria: Map<string, { required: boolean, expected: string }> }}
 */
function determineAcPopulation(population) {
  const undetermined = { determined: false, criteria: new Map() };
  if (!isObject(population) || population.trusted !== true) return undetermined;
  const source = population.source;
  if (
    !isObject(source) ||
    !isNonBlank(source.path) ||
    !isNonBlank(source.approvalRef) ||
    !SHA256_PATTERN.test(lowerHex(source.sha256) ?? '')
  ) {
    return undetermined;
  }
  const list = population.criteria;
  if (!Array.isArray(list) || list.length === 0) return undetermined;
  const criteria = new Map();
  for (const criterion of list) {
    const id = isObject(criterion) ? normalizeQaId(criterion.id) : null;
    if (
      id === null ||
      criteria.has(id) ||
      typeof criterion.required !== 'boolean' ||
      typeof criterion.expected !== 'string'
    ) {
      return undetermined;
    }
    criteria.set(id, { required: criterion.required, expected: criterion.expected });
  }
  return { determined: true, criteria };
}

function rejected(stage, violations) {
  const codes = new Set(violations.map((violation) => violation.code));
  return { accepted: false, stage, rejectReasons: ordered(codes, REJECT_ORDER), violations };
}

function checkAttempts(attempts, basePath, artifactIds, push) {
  let previous = null;
  attempts.forEach((attempt, index) => {
    if (!isObject(attempt)) return;
    const path = `${basePath}/attempts/${index}`;
    const time = typeof attempt.startedAt === 'string' ? Date.parse(attempt.startedAt) : NaN;
    if (Number.isNaN(time)) push('QA_VERIFICATION_ATTEMPT_INVALID', `${path}/startedAt`);
    else {
      if (previous !== null && time <= previous) {
        push('QA_VERIFICATION_ATTEMPTS_UNORDERED', `${path}/startedAt`);
      }
      previous = time;
    }
    const assertions = attempt.assertions;
    if (isObject(assertions) && assertions.passed > assertions.total) {
      push('QA_VERIFICATION_ATTEMPT_INVALID', `${path}/assertions`);
    }
    if (attempt.logRef !== undefined && !artifactIds.has(normalizeQaId(attempt.logRef))) {
      push('QA_ARTIFACT_REF_UNKNOWN', `${path}/logRef`);
    }
  });
}

function checkStatusAgainstAttempts(result, path, push) {
  const attempts = asArray(result.attempts);
  const last = attempts[attempts.length - 1];
  // An invalid status is already reported by the schema; do not report it twice as a mismatch.
  if (
    isObject(last) &&
    STATUS_SEVERITY[result.status] !== undefined &&
    (last.status === 'PASS' || last.status === 'FAIL') &&
    last.status !== result.status
  ) {
    push('QA_VERIFICATION_STATUS_MISMATCH', `${path}/status`);
  }
}

function checkSemantics(evidence, push) {
  const target = isObject(evidence.target) ? evidence.target : {};
  const seenAc = new Set();
  asArray(target.acceptanceCriteria).forEach((criterion, index) => {
    if (!isObject(criterion) || criterion.id === undefined) return;
    const id = normalizeQaId(criterion.id);
    const path = `/target/acceptanceCriteria/${index}/id`;
    if (id === null) push('QA_TARGET_AC_ID_INVALID', path);
    else if (seenAc.has(id)) push('QA_TARGET_AC_ID_DUPLICATE', path);
    else seenAc.add(id);
  });

  const artifactIds = new Set();
  const refs = isObject(evidence.artifacts) ? asArray(evidence.artifacts.refs) : [];
  refs.forEach((ref, index) => {
    if (!isObject(ref)) return;
    const path = `/artifacts/refs/${index}`;
    if (ref.id !== undefined) {
      const id = normalizeQaId(ref.id);
      if (id === null || artifactIds.has(id)) push('QA_ARTIFACT_ID_INVALID', `${path}/id`);
      else artifactIds.add(id);
    }
    if (typeof ref.path === 'string' && isArtifactPathRejected(ref.path)) {
      push('QA_ARTIFACT_PATH_REJECTED', `${path}/path`);
    }
  });

  const seenResults = new Set();
  asArray(evidence.verification).forEach((result, index) => {
    if (!isObject(result)) return;
    const path = `/verification/${index}`;
    const acId = normalizeQaId(result.acId);
    if (acId !== null) {
      if (seenResults.has(acId)) push('QA_VERIFICATION_AC_DUPLICATE', `${path}/acId`);
      seenResults.add(acId);
    }
    const subcases = asArray(result.subcases);
    if (subcases.length === 0) {
      checkStatusAgainstAttempts(result, path, push);
      checkAttempts(asArray(result.attempts), path, artifactIds, push);
    } else {
      const seenSubcases = new Set();
      let worst = null;
      subcases.forEach((subcase, subIndex) => {
        if (!isObject(subcase)) return;
        const subPath = `${path}/subcases/${subIndex}`;
        if (subcase.id !== undefined) {
          const id = normalizeQaId(subcase.id);
          if (id === null || seenSubcases.has(id)) {
            push('QA_VERIFICATION_SUBCASE_ID_INVALID', `${subPath}/id`);
          } else seenSubcases.add(id);
        }
        checkStatusAgainstAttempts(subcase, subPath, push);
        checkAttempts(asArray(subcase.attempts), subPath, artifactIds, push);
        const severity = STATUS_SEVERITY[subcase.status];
        if (severity !== undefined && (worst === null || severity < STATUS_SEVERITY[worst])) {
          worst = subcase.status;
        }
      });
      if (
        worst !== null &&
        STATUS_SEVERITY[result.status] !== undefined &&
        result.status !== worst
      ) {
        push('QA_VERIFICATION_SUBCASE_STATUS_MISMATCH', `${path}/status`);
      }
    }
    asArray(result.controls).forEach((control, controlIndex) => {
      if (isObject(control) && !artifactIds.has(normalizeQaId(control.logRef))) {
        push('QA_ARTIFACT_REF_UNKNOWN', `${path}/controls/${controlIndex}/logRef`);
      }
    });
  });
}

function compareSets(evidence, population, push) {
  const targetIds = new Set(
    asArray(evidence.target.acceptanceCriteria).map((criterion) => normalizeQaId(criterion.id))
  );
  const confirmed = population.determined ? new Set(population.criteria.keys()) : targetIds;
  const resultIds = new Set();
  evidence.verification.forEach((result, index) => {
    const id = normalizeQaId(result.acId);
    resultIds.add(id);
    if (id === null || (!confirmed.has(id) && !targetIds.has(id))) {
      push('QA_VERIFICATION_AC_UNKNOWN', `/verification/${index}/acId`);
    }
  });
  evidence.target.acceptanceCriteria.forEach((criterion, index) => {
    if (!confirmed.has(normalizeQaId(criterion.id))) {
      push('QA_TARGET_AC_UNKNOWN', `/target/acceptanceCriteria/${index}/id`);
    }
  });
  for (const id of confirmed) {
    if (!targetIds.has(id) && resultIds.has(id))
      push('QA_TARGET_AC_MISSING', '/target/acceptanceCriteria');
  }
}

/**
 * Stages 1-4 (§7): decide whether the evidence is accepted as a whole.
 *
 * @param {string | Buffer} raw - the evidence document as received
 * @param {{ population: ReturnType<typeof determineAcPopulation>,
 *   redact?: (text: string) => { text: string, count: number } }} options
 */
function checkQaEvidence(raw, { population, redact = defaultRedact }) {
  if (typeof raw !== 'string' && !Buffer.isBuffer(raw)) {
    return rejected(1, [{ code: 'QA_EVIDENCE_MALFORMED', path: '' }]);
  }
  const bytes = typeof raw === 'string' ? Buffer.byteLength(raw, 'utf8') : raw.length;
  if (bytes > QA_EVIDENCE_LIMITS.evidenceBytes) {
    return rejected(1, [{ code: 'QA_EVIDENCE_TOO_LARGE', path: '' }]);
  }
  let evidence;
  try {
    evidence = JSON.parse(typeof raw === 'string' ? raw : raw.toString('utf8'));
  } catch {
    return rejected(1, [{ code: 'QA_EVIDENCE_MALFORMED', path: '' }]);
  }
  if (nestingDepth(evidence) > QA_EVIDENCE_LIMITS.depth) {
    return rejected(1, [{ code: 'QA_EVIDENCE_TOO_LARGE', path: '' }]);
  }

  const validate = schemaValidator();
  const schemaViolations = validate(evidence)
    ? []
    : validate.errors
        .map((error) => ({
          code: codeForSchemaError(error),
          path: error.instancePath,
          keyword: error.keyword,
        }))
        .filter((violation) => violation.code !== null);
  if (schemaViolations.some((violation) => STAGE_ONE_KEYWORDS.has(violation.keyword))) {
    return rejected(
      1,
      schemaViolations.map(({ code, path }) => ({ code, path }))
    );
  }

  const counter = { count: 0 };
  let redactedEvidence;
  try {
    redactedEvidence = redactCopy(evidence, redact, counter);
  } catch {
    return rejected(2, [{ code: 'QA_EVIDENCE_REDACTION_FAILED', path: '' }]);
  }

  const violations = schemaViolations.map(({ code, path }) => ({ code, path }));
  const push = (code, path) => violations.push({ code, path });
  checkSemantics(evidence, push);
  if (violations.length) return rejected(3, violations);

  compareSets(evidence, population, push);
  if (violations.length) return rejected(4, violations);

  return {
    accepted: true,
    stage: null,
    rejectReasons: [],
    violations: [],
    evidence,
    redactedEvidence,
    redactionCount: counter.count,
  };
}

// §3.5: the open itself must refuse a symlink in any component. Only macOS 11+ offers that to
// Node (O_NOFOLLOW_ANY); Node 22 has no openat2 / RESOLVE_NO_SYMLINKS for Linux, so every other
// platform reads nothing and reports the artifact unresolved.
const O_NOFOLLOW_ANY_DARWIN = 0x20000000;
function canOpenWithoutSymlinks(platform) {
  return platform === 'darwin' && Number.parseInt(release(), 10) >= 20;
}

async function readArtifact(ref, { roots, limits, budget, onBeforeOpen, openFile, platform }) {
  const rootDir = roots?.[ref.root];
  if (typeof rootDir !== 'string' || isArtifactPathRejected(ref.path)) {
    return { state: 'unresolved' };
  }
  if (!canOpenWithoutSymlinks(platform)) return { state: 'unresolved' };
  let realRoot;
  try {
    realRoot = await realpath(rootDir);
  } catch {
    return { state: 'unresolved' };
  }
  const relative = nfc(ref.path);
  // Refuse a visible symlink before opening anything; the open flag covers a later swap.
  let current = realRoot;
  for (const segment of relative.split('/')) {
    current = join(current, segment);
    const entry = await lstat(current).catch(() => null);
    if (entry === null || entry.isSymbolicLink()) return { state: 'unresolved' };
  }
  if (onBeforeOpen) await onBeforeOpen({ root: realRoot, path: relative });
  let handle;
  try {
    handle = await openFile(
      current,
      fsConstants.O_RDONLY | fsConstants.O_NONBLOCK | O_NOFOLLOW_ANY_DARWIN
    );
  } catch {
    return { state: 'unresolved' };
  }
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.nlink !== 1) return { state: 'unresolved' };
    if (stat.size > limits.artifactBytes || budget.used + stat.size > limits.artifactTotalBytes) {
      return { state: 'too-large' };
    }
    const hash = createHash('sha256');
    const chunk = Buffer.alloc(1 << 20);
    let size = 0;
    for (;;) {
      const { bytesRead } = await handle.read(chunk, 0, chunk.length, null);
      if (bytesRead === 0) break;
      size += bytesRead;
      if (size > limits.artifactBytes || budget.used + size > limits.artifactTotalBytes) {
        return { state: 'too-large' };
      }
      hash.update(chunk.subarray(0, bytesRead));
    }
    budget.used += size;
    return { state: 'ok', sha256: hash.digest('hex'), size };
  } catch {
    return { state: 'unresolved' };
  } finally {
    await handle.close();
  }
}

/**
 * §3.5: read and hash every referenced artifact under the read rules.
 *
 * @param {Array<{ id: string, root: string, path: string }>} refs - `artifacts.refs` of accepted evidence
 * @param {{ roots?: { repository?: string, artifacts?: string },
 *   limits?: { artifactBytes: number, artifactTotalBytes: number },
 *   onBeforeOpen?: (target: { root: string, path: string }) => unknown,
 *   openFile?: typeof open, platform?: string }} [options]
 *   `onBeforeOpen` runs after every check and right before the open; tests use it to swap a
 *   directory for a symlink in that window. `openFile` and `platform` let tests observe which
 *   paths reach the open.
 * @returns {Promise<Map<string, { state: 'ok' | 'unresolved' | 'too-large', sha256?: string, size?: number }>>}
 */
async function resolveQaArtifacts(
  refs,
  {
    roots = {},
    limits = QA_EVIDENCE_LIMITS,
    onBeforeOpen,
    openFile = open,
    platform = process.platform,
  } = {}
) {
  const resolutions = new Map();
  const budget = { used: 0 };
  const options = { roots, limits, budget, onBeforeOpen, openFile, platform };
  for (const ref of asArray(refs)) {
    const id = normalizeQaId(ref?.id);
    if (id === null || resolutions.has(id)) continue;
    resolutions.set(id, await readArtifact(ref, options));
  }
  return resolutions;
}

function artifactCode(id, refsById, resolutions) {
  const ref = refsById.get(id);
  const resolution = resolutions.get(id);
  if (!ref || !resolution || resolution.state === 'unresolved') return 'QA_ARTIFACT_UNRESOLVED';
  if (resolution.state === 'too-large') return 'QA_ARTIFACT_TOO_LARGE';
  const declared = lowerHex(ref.sha256);
  if (declared === null || !SHA256_PATTERN.test(declared) || declared !== resolution.sha256) {
    return 'QA_ARTIFACT_HASH_MISMATCH';
  }
  return null;
}

// §5 conditions 1-4 for one result without subcases (an AC or a subcase).
function judgeResult(result, refsById, resolutions) {
  const codes = new Set();
  const records = new Set();
  const attempts = asArray(result.attempts);
  if (result.status !== 'PASS') codes.add('QA_VERIFICATION_NOT_PASS');
  const notRun = result.status === 'SKIP' || result.status === 'NOT_RUN';
  if (!BASIS_VALUES.has(result.basis)) {
    // A check that did not run has no basis to state; NOT_PASS already keeps it uncounted.
    if (!notRun || result.basis !== undefined) codes.add('QA_VERIFICATION_BASIS_MISSING');
  } else if (result.basis === 'explore') codes.add('QA_VERIFICATION_EXPLORE_ONLY');
  if ((result.status === 'PASS' || result.status === 'FAIL') && attempts.length === 0) {
    codes.add('QA_VERIFICATION_ATTEMPTS_EMPTY');
  }
  if (notRun && !NOT_RUN_REASONS.has(result.notRunReason)) {
    records.add('QA_VERIFICATION_REASON_MISSING');
  }
  const statuses = new Set(attempts.map((attempt) => attempt.status));
  if (statuses.has('PASS') && statuses.has('FAIL')) codes.add('QA_VERIFICATION_FLAKY');
  for (const attempt of attempts) {
    const { total, passed } = attempt.assertions ?? {};
    if (!(total >= 1 && passed === total)) codes.add('QA_VERIFICATION_ASSERTIONS_MISSING');
    const logCode = artifactCode(normalizeQaId(attempt.logRef), refsById, resolutions);
    if (logCode) codes.add(logCode);
    if (!isNonBlank(attempt.command)) codes.add('QA_EXECUTION_COMMAND_MISSING');
    if (!Number.isInteger(attempt.exitCode)) codes.add('QA_EXECUTION_EXIT_CODE_UNKNOWN');
    else if ((attempt.status === 'PASS') !== (attempt.exitCode === 0)) {
      codes.add('QA_EXECUTION_EXIT_CODE_MISMATCH');
    }
  }
  return { codes, records };
}

function judgeControls(result, subjectRevision, refsById, resolutions) {
  const records = new Set();
  const controls = asArray(result.controls);
  if (controls.length === 0) records.add('QA_CONTROL_MISSING');
  for (const control of controls) {
    if (control.status === 'PASS') records.add('QA_CONTROL_PASSED');
    if (lowerHex(control.revision) === subjectRevision) records.add('QA_CONTROL_SAME_REVISION');
    if (artifactCode(normalizeQaId(control.logRef), refsById, resolutions)) {
      records.add('QA_CONTROL_LOG_UNRESOLVED');
    }
  }
  return records;
}

// §5 conditions 5-8 and the stage-0 code; independent of the AC's result.
function judgeCommon({
  criterion,
  confirmed,
  population,
  globalCodes,
  revisionCodes,
  refsById,
  resolutions,
  trustedSources,
  independence,
}) {
  const codes = new Set([...globalCodes, ...revisionCodes]);
  const expected = isObject(criterion?.expected) ? criterion.expected : {};
  if (!SOURCE_VALUES.has(expected.source)) codes.add('QA_TARGET_EXPECTED_SOURCE_MISSING');
  else if (expected.source === 'derived') codes.add('QA_TARGET_EXPECTED_DERIVED');
  else if (expected.source === 'reproduced') codes.add('QA_TARGET_EXPECTED_REPRODUCED');
  else {
    const sourceId = normalizeQaId(expected.sourceRef);
    if (sourceId === null || artifactCode(sourceId, refsById, resolutions)) {
      codes.add('QA_TARGET_EXPECTED_SOURCE_UNRESOLVED');
    } else if (!trustedSources.has(sourceId)) {
      codes.add('QA_TARGET_EXPECTED_SOURCE_UNTRUSTED');
    }
  }
  if (typeof expected.value !== 'string') codes.add('QA_TARGET_EXPECTED_MISSING');
  else if (population.determined && confirmed && expected.value !== confirmed.expected) {
    codes.add('QA_TARGET_EXPECTED_MISMATCH');
  }
  if (independence !== 'known') codes.add('QA_INDEPENDENCE_UNKNOWN');
  return codes;
}

function revisionCodes(subjectRevision, observed) {
  const codes = new Set();
  const head = lowerHex(observed?.head);
  if (head === null || !COMMIT_PATTERN.test(head)) codes.add('QA_TARGET_REVISION_UNOBSERVED');
  else if (head !== subjectRevision) codes.add('QA_TARGET_REVISION_STALE');
  if (observed?.dirty !== false) codes.add('QA_TARGET_REVISION_UNOBSERVED');
  return codes;
}

// §7: ids are matched on their original value but output only after redaction. An id the
// redactor changes is replaced by a numbered alias, so references to the same id still agree and
// different ids stay distinct; `<` cannot occur in a valid id, so an alias never equals one.
function createIdAliases(redact) {
  const aliases = new Map();
  return (id) => {
    if (id === null) return null;
    if (!aliases.has(id)) {
      let unchanged = false;
      try {
        unchanged = redact(id).text === id;
      } catch {
        unchanged = false;
      }
      aliases.set(id, unchanged ? id : `<redacted-id-${aliases.size + 1}>`);
    }
    return aliases.get(id);
  };
}

// Rewrites every id field of the redacted copy from the original document, so the copy and the
// result name each id the same way.
function aliasIdsInCopy(original, redactedCopy, outId) {
  const copy = structuredClone(redactedCopy);
  const alias = (source, target, key) => {
    if (!isObject(source) || !isObject(target)) return;
    const id = normalizeQaId(source[key]);
    if (id !== null) target[key] = outId(id);
  };
  const pairs = (source, target, key) =>
    asArray(source?.[key]).map((item, index) => [item, asArray(target?.[key])[index]]);
  for (const [criterion, copied] of pairs(original.target, copy.target, 'acceptanceCriteria')) {
    alias(criterion, copied, 'id');
    alias(criterion?.expected, copied?.expected, 'sourceRef');
  }
  for (const [ref, copied] of pairs(original.artifacts, copy.artifacts, 'refs')) {
    alias(ref, copied, 'id');
  }
  const aliasAttempts = (source, target) => {
    for (const [attempt, copied] of pairs(source, target, 'attempts')) {
      alias(attempt, copied, 'logRef');
    }
  };
  for (const [result, copied] of pairs(original, copy, 'verification')) {
    alias(result, copied, 'acId');
    aliasAttempts(result, copied);
    for (const [subcase, copiedSubcase] of pairs(result, copied, 'subcases')) {
      alias(subcase, copiedSubcase, 'id');
      aliasAttempts(subcase, copiedSubcase);
    }
    for (const [control, copiedControl] of pairs(result, copied, 'controls')) {
      alias(control, copiedControl, 'logRef');
    }
  }
  return copy;
}

// Stands in for a restricted artifact's path in `revision.changedFiles` (§3.5).
const RESTRICTED_FILE = '<restricted-artifact>';

// Case is folded because the volume may ignore it (upper case first, so `ß` meets `ss` as on APFS).
const fileKey = (path) => comparablePath(path.split(sep).join('/')).toUpperCase().toLowerCase();

/** The `fileKey` of the repository file a ref names, or null when the roots do not tell. */
function repositoryFileKey(ref, roots) {
  if (ref.root === 'repository') return fileKey(ref.path);
  if (!roots?.repository || !roots.artifacts) return null;
  const repository = `${fileKey(roots.repository)}/`;
  const file = fileKey(join(roots.artifacts, ref.path));
  return file.startsWith(repository) ? file.slice(repository.length) : null;
}

/** The real path of `dir`; the missing end of a path that no longer exists is kept as given. */
async function realpathOfExisting(dir) {
  try {
    return await realpath(dir);
  } catch {
    const parent = dirname(dir);
    return parent === dir ? dir : join(await realpathOfExisting(parent), basename(dir));
  }
}

/**
 * Stage 5 (§5) and the projection (§8.1). Pure.
 *
 * @param {object} input
 * @param {ReturnType<typeof checkQaEvidence>} input.checked
 * @param {ReturnType<typeof determineAcPopulation>} input.population
 * @param {{ head?: string | null, dirty?: boolean | null, changedFiles?: string[] }} [input.observed]
 * @param {Map<string, { state: string, sha256?: string, size?: number }>} [input.artifactResolutions]
 * @param {string} [input.independence] - only `known` satisfies §5 condition 8
 * @param {Iterable<string>} [input.trustedSourceIds] - artifact ids the host found in a trusted tree
 * @param {(text: string) => { text: string, count: number }} [input.redact] - for `changedFiles`
 * @param {{ repository?: string, artifacts?: string }} [input.roots] - real paths; they tell which
 *   changed file an `artifacts` ref names when that root lies inside the repository
 */
function judgeQaEvidence({
  checked,
  population,
  observed,
  artifactResolutions = new Map(),
  independence = PRODUCTION_INDEPENDENCE,
  trustedSourceIds = [],
  redact = defaultRedact,
  roots,
}) {
  const projectionFor = (verified) =>
    population.determined
      ? {
          total: population.criteria.size,
          verified,
          unverified: population.criteria.size - verified,
        }
      : null;
  const base = {
    accepted: checked.accepted,
    stage: checked.stage,
    rejectReasons: checked.rejectReasons,
    violations: checked.violations,
    populationDetermined: population.determined,
  };
  if (!checked.accepted) {
    return {
      ...base,
      globalReasonCodes: [],
      criteria: [],
      projection: projectionFor(0),
      redaction: null,
      artifacts: [],
    };
  }

  const { evidence } = checked;
  const outId = createIdAliases(redact);
  const redactedEvidence = aliasIdsInCopy(evidence, checked.redactedEvidence, outId);
  const subjectRevision = evidence.target.subjectRevision.toLowerCase();
  const refs = isObject(evidence.artifacts) ? asArray(evidence.artifacts.refs) : [];
  const refsById = new Map(refs.map((ref) => [normalizeQaId(ref.id), ref]));
  const trustedSources = new Set([...trustedSourceIds].map(normalizeQaId));
  const globalCodes = new Set();
  if (!population.determined) globalCodes.add('QA_AC_POPULATION_UNKNOWN');
  if (!isNonBlank(evidence.execution?.runner)) globalCodes.add('QA_EXECUTION_RUNNER_MISSING');
  if (!isNonBlank(evidence.environment?.os)) globalCodes.add('QA_ENVIRONMENT_INCOMPLETE');
  const revision = revisionCodes(subjectRevision, observed);

  const targetById = new Map(
    evidence.target.acceptanceCriteria.map((criterion) => [normalizeQaId(criterion.id), criterion])
  );
  const resultById = new Map(
    evidence.verification.map((result) => [normalizeQaId(result.acId), result])
  );
  const confirmedIds = population.determined
    ? [...population.criteria.keys()]
    : [...targetById.keys()];

  const criteria = confirmedIds.map((acId) => {
    const result = resultById.get(acId);
    const codes = judgeCommon({
      criterion: targetById.get(acId),
      confirmed: population.criteria.get(acId),
      population,
      globalCodes,
      revisionCodes: revision,
      refsById,
      resolutions: artifactResolutions,
      trustedSources,
      independence,
    });
    let records = new Set();
    const subcases = [];
    if (!result) codes.add('QA_VERIFICATION_AC_MISSING');
    else {
      const resultSubcases = asArray(result.subcases);
      if (resultSubcases.length === 0) {
        const judged = judgeResult(result, refsById, artifactResolutions);
        judged.codes.forEach((code) => codes.add(code));
        records = judged.records;
      } else {
        for (const subcase of resultSubcases) {
          const judged = judgeResult(subcase, refsById, artifactResolutions);
          judged.codes.forEach((code) => codes.add(code));
          subcases.push({
            id: outId(normalizeQaId(subcase.id)),
            status: subcase.status,
            reasonCodes: ordered(judged.codes, AC_REASON_ORDER),
            records: ordered(judged.records, RECORD_ORDER),
          });
        }
      }
      judgeControls(result, subjectRevision, refsById, artifactResolutions).forEach((code) =>
        records.add(code)
      );
    }
    return {
      acId: outId(acId),
      required: population.criteria.get(acId)?.required ?? null,
      status: result ? result.status : 'NOT_RUN',
      verified: codes.size === 0,
      reasonCodes: ordered(codes, AC_REASON_ORDER),
      records: ordered(records, RECORD_ORDER),
      subcases,
    };
  });

  // §3.5: a restricted artifact is output by id only, so its path leaves the output copy too.
  const outputRefs = (
    isObject(redactedEvidence.artifacts) ? asArray(redactedEvidence.artifacts.refs) : []
  ).map((ref) => {
    if (ref.sensitivity === 'public') return ref;
    const restricted = { ...ref };
    delete restricted.path;
    return restricted;
  });
  const outputEvidence = isObject(redactedEvidence.artifacts)
    ? { ...redactedEvidence, artifacts: { ...redactedEvidence.artifacts, refs: outputRefs } }
    : redactedEvidence;
  const artifacts = refs.map((ref, index) => {
    const id = normalizeQaId(ref.id);
    const resolution = artifactResolutions.get(id);
    const entry = { id: outId(id), state: resolution?.state ?? 'unresolved' };
    if (ref.sensitivity === 'public') {
      entry.path = nfc(outputRefs[index].path);
      if (resolution?.size !== undefined) entry.size = resolution.size;
    }
    return entry;
  });
  const restrictedFiles = new Set(
    refs.filter((ref) => ref.sensitivity !== 'public').map((ref) => repositoryFileKey(ref, roots))
  );
  let changedFiles;
  try {
    changedFiles = asArray(observed?.changedFiles)
      .filter((file) => typeof file === 'string')
      .map((file) => (restrictedFiles.has(fileKey(file)) ? RESTRICTED_FILE : redact(file).text));
  } catch {
    changedFiles = null;
  }

  return {
    ...base,
    globalReasonCodes: ordered(globalCodes, AC_REASON_ORDER),
    criteria,
    projection: projectionFor(criteria.filter((criterion) => criterion.verified).length),
    revision: {
      observedHead: lowerHex(observed?.head),
      dirty: typeof observed?.dirty === 'boolean' ? observed.dirty : null,
      changedFiles,
    },
    redaction: { replaced: checked.redactionCount, evidence: outputEvidence },
    artifacts,
  };
}

/**
 * Stages 0-5 with every dependency injectable. Tests use this; production uses `auditQaEvidence`.
 *
 * @param {object} input
 * @param {string | Buffer} input.evidence
 * @param {Parameters<typeof determineAcPopulation>[0]} input.population
 * @param {{ head?: string | null, dirty?: boolean | null, changedFiles?: string[] }} [input.observed]
 * @param {{ repository?: string, artifacts?: string }} [input.roots]
 * @param {string} [input.independence]
 * @param {Iterable<string>} [input.trustedSourceIds]
 * @param {(text: string) => { text: string, count: number }} [input.redact]
 * @param {{ artifactBytes: number, artifactTotalBytes: number }} [input.limits]
 * @param {(target: { root: string, path: string }) => unknown} [input.onBeforeOpen]
 */
async function evaluateQaEvidence({
  evidence,
  population,
  observed,
  roots,
  independence = PRODUCTION_INDEPENDENCE,
  trustedSourceIds = [],
  redact,
  limits,
  onBeforeOpen,
}) {
  const settled = determineAcPopulation(population);
  const checked = checkQaEvidence(evidence, { population: settled, ...(redact ? { redact } : {}) });
  const artifactResolutions = checked.accepted
    ? await resolveQaArtifacts(checked.evidence.artifacts?.refs, { roots, limits, onBeforeOpen })
    : new Map();
  const realRoots = {};
  for (const [name, dir] of Object.entries(roots ?? {})) {
    if (typeof dir === 'string') realRoots[name] = await realpathOfExisting(dir);
  }
  return judgeQaEvidence({
    checked,
    population: settled,
    observed,
    artifactResolutions,
    independence,
    trustedSourceIds,
    roots: realRoots,
    ...(redact ? { redact } : {}),
  });
}

/**
 * Production entry point. Independence is always `unknown`, no source is trusted and the AC
 * population is never trusted whatever `population.trusted` says, because the first version wires
 * no host path for any of them (§4.1, §9): every AC stays unverified.
 *
 * @param {{ evidence: string | Buffer, population: Parameters<typeof determineAcPopulation>[0],
 *   observed?: { head?: string | null, dirty?: boolean | null, changedFiles?: string[] },
 *   roots?: { repository?: string, artifacts?: string },
 *   redact?: (text: string) => { text: string, count: number } }} input - `redact` is the
 *   redactor the host built from its `security.redact` setting; omitted, the defaults apply.
 */
function auditQaEvidence({ evidence, population, observed, roots, redact }) {
  return evaluateQaEvidence({
    evidence,
    population: isObject(population) ? { ...population, trusted: false } : population,
    observed,
    roots,
    independence: PRODUCTION_INDEPENDENCE,
    trustedSourceIds: [],
    ...(redact ? { redact } : {}),
  });
}

/**
 * The input a skill reading `qaEvidence` receives (ADR-017 rollout step 5): the redacted copy of
 * accepted evidence, with restricted artifact paths already removed, and the rest of the audit.
 * Built from the audit result alone, so it holds nothing the `--qa-audit-output` file does not.
 * Rejected evidence gives null, and so does an accepted result without its redacted copy.
 *
 * @param {Awaited<ReturnType<typeof auditQaEvidence>>} audit
 * @returns {{ evidence: object, audit: object } | null}
 */
function qaEvidenceSkillInput(audit) {
  if (audit?.accepted !== true || !isObject(audit.redaction?.evidence)) return null;
  const { redaction, ...rest } = audit;
  return {
    evidence: redaction.evidence,
    audit: { ...rest, redaction: { replaced: redaction.replaced } },
  };
}

/**
 * The artifact paths a `QA-EVIDENCE` finding may cite as evidence: the public paths in the skill
 * input's evidence. Restricted refs carry no path there, and are skipped by sensitivity as well.
 *
 * @param {ReturnType<typeof qaEvidenceSkillInput> | undefined} input
 * @returns {string[]}
 */
function qaEvidencePublicPaths(input) {
  const refs = input?.evidence?.artifacts?.refs;
  if (!Array.isArray(refs)) return [];
  return refs
    .filter((ref) => ref?.sensitivity === 'public' && typeof ref.path === 'string' && ref.path)
    .map((ref) => ref.path);
}

;// CONCATENATED MODULE: ./src/lib/finding-factory.mjs



// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FINDING_SEVERITIES = /** @type {const} */ ((/* unused pure expression or super */ null && (['blocker', 'warning', 'nit'])));
const FINDING_CONFIDENCE = /** @type {const} */ ((/* unused pure expression or super */ null && (['high', 'medium', 'low'])));

/**
 * Scope vocabulary for a finding (#1644 Phase 1).
 * - `in-diff`: introduced or changed by the added lines of this diff
 * - `pre-existing`: inside a changed file but outside the added lines
 * @see docs/review/output-format.md
 */
const FINDING_SCOPES = /** @type {const} */ ((/* unused pure expression or super */ null && (['in-diff', 'pre-existing'])));

/**
 * Fail-safe default scope. Unknown/absent scope MUST NOT demote a finding,
 * so the default is the non-demoting value (`in-diff`), mirroring the
 * "unknown severity → major" fail-safe direction of normalizeSeverity.
 */
const DEFAULT_FINDING_SCOPE = /** @type {const} */ ('in-diff');

/**
 * Canonical severity ranking for the output schema vocabulary
 * (ascending: higher number = more severe). Single source of truth for every
 * module that needs to compare or sort severities.
 * @see .claude/rules/review-core.md for the canonical severity mapping
 */
const SEVERITY_RANK = /** @type {const} */ ({ info: 0, minor: 1, major: 2, critical: 3 });

const SUPPRESS_REASONS = {
  LOW_CONFIDENCE: 'low_confidence',
  DUPLICATE: 'duplicate',
  STYLE_ONLY: 'style_only',
  INSUFFICIENT_EVIDENCE: 'insufficient_evidence',
  /**
   * RETIRED as a producible disposition (#1857 / ADR-007 `observe` 条件 3).
   * It used to mean two different things at once — "same ruleId already shown"
   * and "did not fit the overview cap". The first is now `DUPLICATE`; the
   * second is a ranking outcome with no reason code at all
   * (`rankFindingsForOutput().overflow`). The key is kept because run records
   * written before the split still carry this value and must stay readable.
   */
  COVERED_BY_HIGHER_LEVEL: 'covered_by_higher_level_finding',
};

// ---------------------------------------------------------------------------
// Format helpers (finding-format)
// ---------------------------------------------------------------------------

function normalizeWhitespace(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clamp(text, maxChars) {
  const normalized = normalizeWhitespace(text);
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, Math.max(0, maxChars - 1))}…`;
}

/**
 * Format a finding message for line-comments (`<file>:<line>: <message>`).
 * @param {{
 *   finding: string,
 *   evidence: string,
 *   impact: string,
 *   fix: string,
 *   severity: typeof FINDING_SEVERITIES[number],
 *   confidence: typeof FINDING_CONFIDENCE[number],
 * }} finding
 */
function formatFindingMessage({ finding, evidence, impact, fix, severity, confidence }) {
  const sev = FINDING_SEVERITIES.includes(severity) ? severity : 'warning';
  const conf = FINDING_CONFIDENCE.includes(confidence) ? confidence : 'medium';

  return [
    `Finding: ${clamp(finding, 80)}`,
    `Evidence: ${clamp(evidence, 60)}`,
    `Impact: ${clamp(impact, 60)}`,
    `Fix: ${clamp(fix, 80)}`,
    `Severity: ${sev}`,
    `Confidence: ${conf}`,
  ].join(' ');
}

const LABEL_NAMES = ['Finding', 'Evidence', 'Impact', 'Fix', 'Severity', 'Confidence'];
const LABEL_ALTERNATION = LABEL_NAMES.join('|');

/**
 * Self-reported scope label (#1644). Deliberately NOT a bare member of
 * LABEL_NAMES: an unconstrained `Scope:` in the label alternation would let any
 * prose occurrence (OAuth / IAM scopes appear verbatim in real review text)
 * terminate the preceding Evidence/Fix capture and silently truncate it. The
 * value is therefore constrained to the known vocabulary — both when extracting
 * the label and when using it as a capture terminator.
 */
const SCOPE_VALUE_PATTERN = 'in[-_ ]?diff|pre[-_ ]?existing';
const RE_SCOPE_LABEL_SOURCE = (/* unused pure expression or super */ null && (`(?:^|\\s)Scope:\\s*(?:${SCOPE_VALUE_PATTERN})\\b`));
const RE_SCOPE_LABEL = new RegExp(`(?:^|\\s)Scope:\\s*(${SCOPE_VALUE_PATTERN})\\b`, 'i');

/**
 * Extract the self-reported `Scope:` label value from a message (#1644).
 *
 * The single reader of the label grammar: `parseFindingMessage` here and
 * `resolveFindingScope` (src/lib/verifier.mjs) both go through this function,
 * so `SCOPE_VALUE_PATTERN` stays the one place the vocabulary is written.
 * The value is constrained to the known vocabulary so that prose containing
 * the word "Scope:" (OAuth / IAM scopes are common in review text) cannot be
 * mistaken for a self-report, and so that an out-of-vocabulary label
 * (`Scope: unknown`) yields `null` rather than being normalized into a
 * fabricated self-report.
 *
 * A function rather than an exported RegExp: sharing one regex object across
 * modules would also share its `lastIndex`, so adding `g` or `y` later would
 * silently make the match position depend on the previous caller. The regex
 * stays module-private and stateless (`i` only) behind this boundary.
 *
 * @param {string|null|undefined} message
 * @returns {string|null} the raw matched vocabulary token (not normalized —
 *   pass it through `normalizeScope` for the canonical value), or `null` when
 *   the message carries no in-vocabulary `Scope:` label
 */
function matchSelfReportedScope(message) {
  return RE_SCOPE_LABEL.exec(String(message ?? ''))?.[1] ?? null;
}

/**
 * Remove the self-reported `Scope:` label from a finding message (#1915 A).
 *
 * The label is a prompt-protocol artifact, not reviewer content: it is consumed
 * by `resolveFindingScope` (src/lib/verifier.mjs), where the machine
 * determination from the parsed diff OUTRANKS it. Once a finding carries a
 * resolved `scope` field, the two can disagree — that disagreement is a
 * designed state, counted as `debug.scopeStats.mismatch` — and a surface that
 * renders both puts two opposite scopes on one finding.
 *
 * Callers MUST only strip when the finding actually carries a resolved `scope`.
 * On a legacy artifact that predates the field the self-report is the only
 * scope information there is, so removing it would delete information rather
 * than de-duplicate it.
 *
 * Same shape as `stripTraceabilityRefs`: the grammar is shared with the
 * extraction regex above, so the strip can never target a different set of
 * strings than the parse does.
 * @param {string|null|undefined} message
 * @returns {string} the message with every self-reported `Scope:` label removed
 */
function stripSelfReportedScope(message) {
  return String(message ?? '').replace(new RegExp(RE_SCOPE_LABEL_SOURCE, 'gi'), '');
}

/**
 * Traceability ref labels (#1666 / #1545 Phase 2).
 * @see docs/review/output-format.md
 */
const REF_LABEL_NAMES = /** @type {const} */ (['CriterionRefs', 'ArtifactRefs']);
const REF_LABEL_ALTERNATION = REF_LABEL_NAMES.join('|');

/**
 * Single source of truth for every label a finding message may carry.
 *
 * Any consumer that needs to know "this word followed by a colon is structural,
 * not content" MUST import this instead of re-listing the labels. `Suggestion`
 * is an accepted alias of `Fix` in the verifier's actionability check, but it
 * was missing from the reserved set, so `CriterionRefs: AC-4, Suggestion: …`
 * swallowed the suggestion and emitted `"Suggestion"` as a ref value.
 */
const RESERVED_FINDING_LABELS = /** @type {const} */ ([
  ...LABEL_NAMES,
  'Suggestion',
  'Scope',
  ...REF_LABEL_NAMES,
]);
const RESERVED_LABEL_ALTERNATION = RESERVED_FINDING_LABELS.join('|');

/**
 * Grammar of the traceability-ref labels. Same containment problem as the Scope
 * label — an unconstrained `CriterionRefs:` in LABEL_ALTERNATION would let any
 * prose occurrence terminate the preceding Evidence/Fix capture and silently
 * truncate it — but refs are free-form identifiers, so a closed value vocabulary
 * is not available. The value is constrained by SHAPE instead:
 *
 * - a ref token is whitespace-free (`AC-4`, `TC-7`, `plan.md#AC-4`), so prose —
 *   which always continues with spaces — cannot satisfy the label;
 * - a list is separated by `,` or `、`, so an adjacent label (` Severity: warning`)
 *   ends it rather than being swallowed;
 * - a token that is itself a reserved label followed by a colon is rejected, so
 *   a stray trailing comma cannot consume the next label;
 * - a `https://…` value is rejected: it truncates at the scheme colon, so URLs
 *   are not a supported ref shape (write the repo-relative anchor instead);
 * - matching is case-SENSITIVE, so the lowerCamel schema field name
 *   (`criterionRefs`) quoted inside review prose is not read as a label.
 *
 * LABEL_PREFIX is a zero-width negative lookbehind rather than a consuming
 * `(?:^|\s)`: the label may follow Japanese punctuation (`…直す。CriterionRefs:`
 * is what the filling skills actually emit), and stripping a segment must not
 * eat the punctuation that preceded it. A backtick is deliberately NOT a valid
 * prefix — docs and SKILL.md wrap label mentions in backticks precisely so that
 * prose about a label never becomes a label.
 *
 * River Review does not own these identifiers: they are copied verbatim from
 * the upstream artifact and never minted, validated, or renamed here.
 */
const LABEL_PREFIX = '(?<![^\\s。、（）「」])';
const REF_COLON = '[:：]';
const REF_SEPARATOR = '[ \\t]*[,、][ \\t]*';
const REF_TOKEN_BODY = `(?!(?:${RESERVED_LABEL_ALTERNATION})${REF_COLON})(?!https?:\\/\\/)(?:\\.{1,2}\\/)?[A-Za-z0-9][\\w.#/-]*`;
// Markdown-quoted values (`` `plan.md#AC-4` ``) are accepted and unwrapped.
const REF_TOKEN_PATTERN = `\`?${REF_TOKEN_BODY}\`?`;
const REF_LIST_PATTERN = `${REF_TOKEN_PATTERN}(?:${REF_SEPARATOR}${REF_TOKEN_PATTERN})*`;
const REF_LABEL_HEAD = `${LABEL_PREFIX}(?:${REF_LABEL_ALTERNATION})${REF_COLON}[ \\t]*`;
// A refs label is structural as soon as it is followed by something that looks
// like a value — including a URL, which is NOT a supported ref shape. Otherwise
// `Fix: … ArtifactRefs: https://…` would leave the unsupported value glued to
// the Fix text instead of merely being dropped.
const REF_VALUE_START = `(?:${REF_TOKEN_PATTERN}|https?:\\/\\/\\S)`;

/**
 * Terminator alternation shared by every field capture. A Scope or refs label
 * ends a capture only when it carries a well-formed value, so prose mentioning
 * the label word does not truncate the preceding field.
 *
 * The leading whitespace matcher is a single `\s`, not `\s+`: the terminator is
 * always used inside a lookahead behind a lazy `[^]*?`, so an unbounded `\s+`
 * re-scans the whole whitespace run at every position the lazy quantifier steps
 * to — quadratic on a message padded with spaces (measured: 1.2 s at 20k
 * spaces). Matching only the whitespace character immediately before the label
 * is equivalent, because every consumer trims the captured field.
 */
const FIELD_TERMINATOR = [
  `\\s(?:${LABEL_ALTERNATION}):`,
  `\\sScope:\\s*(?:${SCOPE_VALUE_PATTERN})\\b`,
  `${REF_LABEL_HEAD}${REF_VALUE_START}`,
  '$',
].join('|');

const RE_REF_LABELS = Object.fromEntries(
  REF_LABEL_NAMES.map((label) => [
    label,
    new RegExp(`${LABEL_PREFIX}${label}${REF_COLON}[ \\t]*(${REF_LIST_PATTERN})`, 'g'),
  ])
);

/** Every traceability-ref segment in a message, for removal. */
const RE_REF_SEGMENTS_SOURCE = (/* unused pure expression or super */ null && (`${REF_LABEL_HEAD}${REF_LIST_PATTERN}`));

/**
 * The full field text of every traceability-ref label — from the label to the
 * next recognized label — not just the strictly-parsed value list.
 *
 * The verifier uses this to decide which file references in a message are
 * artifact citations rather than evidence claims. It is deliberately wider than
 * the extraction grammar so that a shape we do not parse (a space-separated
 * list, a URL) still does not destroy the whole finding.
 * @param {string|null|undefined} message
 * @returns {string[]}
 */
function extractRefFieldSpans(message) {
  const re = new RegExp(
    `${REF_LABEL_HEAD}(?=${REF_VALUE_START})([^]*?)(?=${FIELD_TERMINATOR})`,
    'g'
  );
  return [...String(message ?? '').matchAll(re)].map((m) => m[1]);
}

/**
 * Remove the traceability-ref segments from a finding message.
 *
 * Consumers that measure the message body with deliberately greedy regexes —
 * the verifier's minimum-length checks on Evidence and Fix read to end-of-line —
 * MUST call this first, so appended refs cannot pad a too-short field into
 * passing. Removal only ever makes those checks stricter, so it cannot be used
 * to smuggle content past them. Checks that scan for file references must NOT
 * use this (deleting text would let a hallucinated path escape) — see
 * `extractRefFieldSpans`.
 * @param {string|null|undefined} message
 * @returns {string} the message as it read before the refs labels existed
 */
function stripTraceabilityRefs(message) {
  return String(message ?? '').replace(new RegExp(RE_REF_SEGMENTS_SOURCE, 'g'), '');
}

/**
 * Extract one traceability ref label into a string array. Every occurrence of
 * the label is merged (a model that repeats `CriterionRefs:` must not have the
 * later ones silently dropped) and duplicates are removed, order preserved.
 * @param {string} text
 * @param {typeof REF_LABEL_NAMES[number]} label
 * @returns {string[]|null} null when the label is absent or carries no token,
 *   so the field is omitted downstream instead of emitted as an empty array.
 */
function extractRefs(text, label) {
  const refs = [];
  for (const match of text.matchAll(RE_REF_LABELS[label])) {
    for (const raw of match[1].split(/[,、]/)) {
      const ref = raw
        .trim()
        .replace(/^`+|`+$/g, '')
        .trim();
      if (ref.length > 0 && !refs.includes(ref)) refs.push(ref);
    }
  }
  return refs.length > 0 ? refs : null;
}

/**
 * Parse a labeled finding message string into structured fields.
 * @param {string} message
 * @returns {{ title: string, evidence: string[], impact: string, suggestion: string, severity: string|null, confidence: string|null, scope: string|null, criterionRefs: string[]|null, artifactRefs: string[]|null }}
 */
function parseFindingMessage(message) {
  const text = String(message ?? '');
  const get = (label) => {
    const re = new RegExp(`${label}:\\s*([^]*?)(?=${FIELD_TERMINATOR})`, 'm');
    return (text.match(re)?.[1] ?? '').trim();
  };
  const evidenceText = get('Evidence');
  return {
    title: get('Finding'),
    evidence: evidenceText ? [evidenceText] : [],
    impact: get('Impact'),
    suggestion: get('Fix'),
    severity: get('Severity') || null,
    confidence: get('Confidence') || null,
    // Optional LLM self-report (#1644). Machine determination in verifier.mjs
    // takes precedence; this is only the fallback when the diff cannot decide.
    // Null when the label is absent or carries an out-of-vocabulary value.
    scope: matchSelfReportedScope(text),
    // Optional traceability refs (#1666). Purely additive metadata: they never
    // reach the verifier's `verified` decision or any gate.
    criterionRefs: extractRefs(text, 'CriterionRefs'),
    artifactRefs: extractRefs(text, 'ArtifactRefs'),
  };
}

/**
 * Normalize a finding scope value to the output schema vocabulary.
 * Unknown / absent values fail safe to `in-diff` so that an undetermined
 * scope never demotes a finding.
 * @param {string|null|undefined} rawScope
 * @returns {'in-diff'|'pre-existing'}
 */
function normalizeScope(rawScope) {
  // Collapse the separator variants the Scope label accepts (`in diff`,
  // `pre_existing`, …) onto the canonical hyphenated vocabulary.
  const canonical = String(rawScope ?? '')
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-');
  switch (canonical) {
    case 'pre-existing':
    case 'preexisting':
      return 'pre-existing';
    case 'in-diff':
    case 'indiff':
      return 'in-diff';
    default:
      return DEFAULT_FINDING_SCOPE;
  }
}

/**
 * Map internal severity vocabulary (blocker/warning/nit) to output schema vocabulary.
 * Accepts both vocabularies; unknown values default to 'major' (fail-safe).
 * @param {string|null|undefined} internalSeverity
 * @returns {'critical'|'major'|'minor'|'info'}
 */
function normalizeSeverity(internalSeverity) {
  switch (
    String(internalSeverity ?? '')
      .toLowerCase()
      .trim()
  ) {
    case 'blocker':
    case 'critical':
      return 'critical';
    case 'warning':
    case 'major':
      return 'major';
    case 'nit':
    case 'minor':
      return 'minor';
    case 'info':
      return 'info';
    default:
      return 'major';
  }
}

/**
 * Map output schema severity to P1/P2/P3/P4 priority label.
 * @param {'critical'|'major'|'minor'|'info'|string|null|undefined} severity
 * @returns {'P1'|'P2'|'P3'|'P4'}
 */
function severityToPriority(severity) {
  switch ((severity ?? '').toLowerCase().trim()) {
    case 'critical':
      return 'P1';
    case 'major':
      return 'P2';
    case 'minor':
      return 'P3';
    case 'info':
      return 'P4';
    default:
      return 'P2';
  }
}

/**
 * Labels a finding message may carry.
 *
 * `REQUIRED` are the machine-load-bearing labels: `normalizeSeverity`,
 * `severityToPriority`, and the classifier's low-confidence suppression all
 * key off Severity/Confidence, so a finding without them cannot be scored and
 * must fail validation (fail-safe → dropped, and heuristic fallback when the
 * whole batch is invalid).
 *
 * `RECOMMENDED` are prose content labels. When a model emits the finding text
 * inline (as observed in a calibration run where Severity/Confidence were
 * appended at end-of-line but the content labels were omitted), their absence
 * loses no reviewer content — `parseFindingMessage`/finding construction fall
 * back to the raw message for the title — so they are reported but do not
 * invalidate the finding. This keeps validation aligned with the model's
 * natural output instead of collapsing an otherwise-usable batch to the
 * heuristic fallback. The per-finding verifier (verifier.mjs) still enforces
 * evidence/actionability as a non-fatal filter downstream.
 */
const REQUIRED_FINDING_LABELS = (/* unused pure expression or super */ null && (['Severity:', 'Confidence:']));
const RECOMMENDED_FINDING_LABELS = (/* unused pure expression or super */ null && (['Finding:', 'Evidence:', 'Impact:', 'Fix:']));

/**
 * Validate whether a finding message contains the required labeled fields.
 * @param {string} message
 * @returns {{ ok: boolean, missing: string[], missingRecommended: string[], invalid: string[] }}
 */
function validateFindingMessage(message) {
  const text = String(message ?? '');
  const missing = REQUIRED_FINDING_LABELS.filter((label) => !text.includes(label));
  const missingRecommended = RECOMMENDED_FINDING_LABELS.filter((label) => !text.includes(label));

  const sevMatch = /Severity:\s*(\w+)/.exec(text);
  const confMatch = /Confidence:\s*(\w+)/.exec(text);
  const severity = sevMatch?.[1]?.toLowerCase() ?? null;
  const confidence = confMatch?.[1]?.toLowerCase() ?? null;

  const invalid = [];
  if (severity && !FINDING_SEVERITIES.includes(severity)) invalid.push(`Severity:${severity}`);
  if (confidence && !FINDING_CONFIDENCE.includes(confidence))
    invalid.push(`Confidence:${confidence}`);

  return {
    ok: missing.length === 0 && invalid.length === 0,
    missing,
    missingRecommended,
    invalid,
  };
}

// ---------------------------------------------------------------------------
// Classifier (finding-classifier)
// ---------------------------------------------------------------------------

function evidenceTotalChars(finding) {
  const ev = finding.evidence;
  if (!Array.isArray(ev) || ev.length === 0) return 0;
  return ev.reduce((sum, e) => sum + String(e ?? '').length, 0);
}

function deduplicateWithinFile(findings) {
  const seen = new Set();
  return findings.filter((f) => {
    const ruleId = String(f.ruleId ?? '');
    if (ruleId === 'unknown') return true;
    const key = `${f.file ?? ''}::${ruleId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function deduplicateWithinPR(findings) {
  const seen = new Set();
  return findings.filter((f) => {
    const key = String(f.ruleId ?? '');
    if (key === 'unknown') return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Stage 1 of the classification pipeline (#1857 Phase 1): the deterministic,
 * cheap prefilter. It owns the four dispositions that need no semantic
 * judgement — low confidence, insufficient evidence, style-only, and
 * deterministic duplicate — and nothing else. Scoring, the overview cap and
 * output ordering belong to {@link rankFindingsForOutput}; semantic
 * adjudication belongs to {@link adjudicateFindings}.
 *
 * Suppressed entries are copies (`{ ...finding, suppressReason }`); the input
 * findings are never mutated. `retained` holds the ORIGINAL objects.
 *
 * @param {object[]} findings
 * @returns {{ retained: object[], suppressed: object[] }}
 * @see docs/adr/007-semantic-precision-pass.md
 */
function prefilterFindings(findings) {
  const suppressed = [];
  const active = [];

  for (const finding of findings) {
    if (finding.confidence === 'low' && finding.severity !== 'critical') {
      suppressed.push({ ...finding, suppressReason: SUPPRESS_REASONS.LOW_CONFIDENCE });
      continue;
    }
    if (evidenceTotalChars(finding) < 30 && finding.severity !== 'critical') {
      suppressed.push({ ...finding, suppressReason: SUPPRESS_REASONS.INSUFFICIENT_EVIDENCE });
      continue;
    }
    const ruleId = String(finding.ruleId ?? '');
    if (finding.severity === 'minor' && /readability|style|format/i.test(ruleId)) {
      suppressed.push({ ...finding, suppressReason: SUPPRESS_REASONS.STYLE_ONLY });
      continue;
    }
    active.push(finding);
  }

  const deduped = deduplicateWithinPR(deduplicateWithinFile(active));
  const dedupedSet = new Set(deduped.map((f) => f.id));
  for (const f of active) {
    if (!dedupedSet.has(f.id)) {
      suppressed.push({ ...f, suppressReason: SUPPRESS_REASONS.DUPLICATE });
    }
  }

  return { retained: deduped, suppressed };
}

/**
 * Stage 2 of the classification pipeline (#1857 Phase 1): the seam where the
 * Semantic Precision Pass (the Judge of ADR-007) will run.
 *
 * In Phase 1 this is deliberately the identity function — it retains every
 * input finding and suppresses none — so that `classifyFindings` reproduces
 * the pre-refactor result exactly. Phase 2 fills the body in; the contract
 * that Phase 2 must keep is that a Judge failure returns every input finding
 * in `retained` rather than an empty list (ADR-007 "Judge 失敗時は legacy
 * findings をそのまま Gate へ渡す").
 *
 * @param {object[]} findings
 * @param {{ reviewMode?: 'tiny'|'medium'|'large' }} [_options]
 * @returns {{ retained: object[], suppressed: object[] }}
 * @see docs/adr/007-semantic-precision-pass.md
 */
function adjudicateFindings(findings, _options = {}) {
  return { retained: [...findings], suppressed: [] };
}

/**
 * Stage 3 of the classification pipeline (#1857 Phase 1): scoring, output
 * ordering and the overview cap.
 *
 * Phase 1 (#1912) split the two branches that both pushed
 * `COVERED_BY_HIGHER_LEVEL` but left the emitted value identical. This function
 * now carries the value split that ADR-007 asks for ("`COVERED_BY_HIGHER_LEVEL`
 * は Phase 1 で 2 つに割り、重複側だけを `duplicate` へ寄せ、上限側は
 * `rankFindingsForOutput` の出力として表現する"), which is the `observe`
 * entry condition 3:
 *
 * - **duplicate** — a second finding carrying an already-shown non-`unknown`
 *   ruleId. That IS a disposition, so it goes to `suppressed` under the same
 *   `SUPPRESS_REASONS.DUPLICATE` that {@link prefilterFindings} uses. Reached
 *   through {@link classifyFindings} this branch is unreachable, because
 *   `prefilterFindings` has already collapsed every duplicate ruleId; it is kept
 *   so the function is also correct when called on a non-prefiltered set.
 * - **overview cap overflow** — a finding that did not fit within
 *   `maxOverview`. Per ADR-007 this is NOT a disposition but a ranking outcome,
 *   so it carries no `suppressReason` and is returned in its own `overflow`
 *   list. Keeping it out of `suppressed` is what lets a suppression breakdown be
 *   counted without mixing two different events.
 *
 * `overflow` holds the ORIGINAL objects, like `overview` — the finding was not
 * judged, only ranked below the cut.
 *
 * NO FINGERPRINT (#1857 / #1823). Neither `overflow` nor `suppressed` carries
 * `fingerprint` / `fingerprintV2`. The pipeline builds `findings` without them
 * (`src/lib/review-engine.mjs:701`), and `annotateFingerprints` returns COPIES
 * (`:721`), so the annotated set local-runner puts in `result.findings`
 * (`src/lib/local-runner.mjs:570,634`) shares no objects with
 * `result.classified`. A consumer must therefore join these lists by `id`
 * (`rr-N`, unique within one run record) and not by fingerprint. Running the
 * ranking output through `annotateFingerprints` would change what every
 * `classified.*` list contains, which is a wider change than the split this
 * function implements.
 *
 * @param {object[]} findings
 * @param {{ reviewMode?: 'tiny'|'medium'|'large' }} [options]
 * @returns {{ overview: object[], inlineCandidates: object[], suppressed: object[], overflow: object[] }}
 * @see docs/adr/007-semantic-precision-pass.md
 */
function rankFindingsForOutput(findings, options = {}) {
  const reviewMode = options.reviewMode ?? 'medium';
  const maxOverview = reviewMode === 'tiny' ? 3 : reviewMode === 'large' ? 8 : 5;

  const suppressed = [];
  const overflow = [];
  const sorted = [...findings].sort(
    (a, b) => computeFindingBreakdown(b).composite - computeFindingBreakdown(a).composite
  );

  const overview = [];
  const overviewRuleIds = new Set();
  for (const f of sorted) {
    const rid = String(f.ruleId ?? '');
    const isUnknown = rid === 'unknown';
    if (!isUnknown && overviewRuleIds.has(rid)) {
      suppressed.push({ ...f, suppressReason: SUPPRESS_REASONS.DUPLICATE });
    } else if (overview.length < maxOverview) {
      overview.push(f);
      if (!isUnknown) overviewRuleIds.add(rid);
    } else {
      overflow.push(f);
    }
  }

  return { overview, inlineCandidates: [], suppressed, overflow };
}

/**
 * Compatibility facade over the three stages above (#1857 Phase 1). With
 * adjudication disabled — the only state shipped so far — `overview` and the
 * ORDER of `suppressed` are identical to the pre-split implementation:
 * prefilter dispositions first (in input order, duplicates last), then
 * adjudication, then any ranking-stage duplicate.
 *
 * `suppressed` now holds dispositions ONLY. The findings that fell off the
 * overview cap are returned separately in `overflow` and carry no
 * `suppressReason`, per ADR-007 — see {@link rankFindingsForOutput}.
 *
 * @param {object[]} findings
 * @param {{ reviewMode?: 'tiny'|'medium'|'large' }} [options]
 * @returns {{ overview: object[], inlineCandidates: object[], suppressed: object[], overflow: object[] }}
 */
function classifyFindings(findings, options = {}) {
  const prefiltered = prefilterFindings(findings);
  const adjudicated = adjudicateFindings(prefiltered.retained, options);
  const ranked = rankFindingsForOutput(adjudicated.retained, options);

  return {
    overview: ranked.overview,
    inlineCandidates: ranked.inlineCandidates,
    suppressed: [...prefiltered.suppressed, ...adjudicated.suppressed, ...ranked.suppressed],
    overflow: ranked.overflow,
  };
}

// ---------------------------------------------------------------------------
// Fingerprint (finding-fingerprint)
// ---------------------------------------------------------------------------

/**
 * Shared normalized key base for both fingerprint algorithms:
 * `ruleId::file::first-60-chars-of-normalized-message`. The v1 hash input is
 * exactly this string; v2 appends a line segment to the SAME base so the two
 * algorithms cannot drift on normalization or truncation rules (#1797).
 */
function fingerprintKeyBase(finding) {
  const ruleId = String(finding.ruleId ?? 'unknown');
  const file = String(finding.file ?? '');
  const msgNorm = String(finding.message ?? finding.title ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return `${ruleId}::${file}::${msgNorm}`;
}

/**
 * Stable fingerprint for a finding so that the same logical issue can be
 * matched across review runs even when IDs regenerate.
 *
 * Strategy: hash(ruleId + file + first-60-chars-of-message).
 * Intentionally omits lineStart/lineEnd because line numbers shift as code
 * changes, but the same logical finding should still be considered persisting.
 *
 * This is the `v1` algorithm (`context.fingerprintAlgo` in
 * schemas/suppression-context.schema.json). Its input MUST NOT change:
 * review-differ.mjs and runs-digest.mjs use it for cross-run finding tracking,
 * and every suppression already persisted in `.river/memory/index.json`
 * stores a v1 value (#1797).
 */
function computeFingerprint(finding) {
  return createHash('sha256').update(fingerprintKeyBase(finding)).digest('hex').slice(0, 16);
}

/**
 * Line-anchored fingerprint (`v2`, #1797). Same key base as v1 plus the
 * finding's start line, so suppressing one occurrence of a kind does NOT
 * suppress every same-kind finding in the same file (v1 collapses them
 * because heuristic detector messages are static per kind).
 *
 * Known, deliberate trade-off: a v2 suppression stops matching when the
 * finding's line shifts (any edit above it re-surfaces the finding). That is
 * inherent to line anchoring; v1 remains the default for suppressions that
 * should survive line drift.
 *
 * Line resolution mirrors the pipeline's dual field convention
 * (`lineStart` internally, `line` on comments/issues — see
 * src/lib/review-plan.mjs normalizeFindingForArtifact). A finding that is not
 * line-anchored hashes with line 0, keeping the value stable and distinct
 * from v1.
 */
function computeFingerprintV2(finding) {
  const lineStart = finding.lineStart ?? finding.line;
  const line = Number.isInteger(lineStart) && lineStart >= 1 ? lineStart : 0;
  const raw = `${fingerprintKeyBase(finding)}::L${line}`;
  return createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

/**
 * Annotate findings with their fingerprints (non-mutating). `fingerprint`
 * stays the v1 value (unchanged consumers: review-differ, runs-digest,
 * existing suppressions); `fingerprintV2` is the line-anchored value used by
 * applySuppressions for entries with `fingerprintAlgo: 'v2'` (#1797).
 */
function annotateFingerprints(findings) {
  return findings.map((f) => ({
    ...f,
    fingerprint: computeFingerprint(f),
    fingerprintV2: computeFingerprintV2(f),
  }));
}

/**
 * Decide which fingerprint algorithm a 16-hex value belongs to, by looking it
 * up among findings that already carry BOTH annotations (#1823 残件2).
 *
 * v1 and v2 share one 16-hex space, so a value copied out of `river review
 * --debug` is indistinguishable on sight. Every consumer that indexes findings
 * by `finding.fingerprint` (shadow aggregation, `promote propose`) therefore
 * fails to match a v2 value with no error of any kind. This classifier is what
 * lets those consumers say WHICH mistake was made instead of staying silent:
 * the run records already persist `fingerprintV2` alongside `fingerprint`
 * (annotateFingerprints runs before the record is saved), so the algorithm can
 * be inferred rather than declared by the caller.
 *
 * `v1` wins when a finding somehow carries the same value in both fields,
 * because v1 is what the consumers index — reporting `v2` there would send the
 * reader after a mismatch that does not exist.
 *
 * @param {string} fingerprint 16-hex value to classify.
 * @param {Iterable<object>} findings Findings annotated by annotateFingerprints.
 * @returns {'v1'|'v2'|null} null when the value matches no known finding.
 */
function finding_factory_classifyFingerprintAlgo(fingerprint, findings) {
  if (typeof fingerprint !== 'string' || fingerprint.length === 0) return null;
  let sawV2 = false;
  for (const finding of findings ?? []) {
    if (finding?.fingerprint === fingerprint) return 'v1';
    if (finding?.fingerprintV2 === fingerprint) sawV2 = true;
  }
  return sawV2 ? 'v2' : null;
}

/**
 * Warning text for a `findingFingerprint` that joins to no saved finding
 * (#1823 残件2). Exported so the emitting sites and their tests share ONE
 * string, the same contract as `formatUnknownFingerprintAlgoWarning`
 * (src/lib/suppression.mjs).
 *
 * @param {{ fingerprint: string, likelyAlgo: 'v2'|null }} entry
 */
function finding_factory_formatUnmatchedFeedbackFingerprintWarning({ fingerprint, likelyAlgo }) {
  const head = `Warning: findingFingerprint ${fingerprint} matches no finding in the saved runs under .river/runs/`;
  if (likelyAlgo === 'v2') {
    return (
      `${head}; it is the v2 (line-anchored) fingerprint of a saved finding. ` +
      'Feedback is joined on the v1 fingerprint, so this entry stays unjoined and clusters under its own key. ' +
      'Re-record it with the v1 value from `river review --debug`.'
    );
  }
  return `${head}. Check the value copied from \`river review --debug\`.`;
}

;// CONCATENATED MODULE: ./src/lib/shadow-aggregate.mjs
// Shadow aggregate (#1574 P1) — read-only multi-run aggregation.
//
// Aggregates completed review runs (`.river/runs/`) and captured feedback
// (`.river/feedback/*.jsonl`) into a single observation artifact plus at most
// ONE ReviewImprovementCandidate, WITHOUT mutating any repository surface.
//
// Read-only by construction: this module performs no filesystem, network, or
// process side effects at all — callers pass already-loaded records in and get
// plain objects back. The `warn` option added in #1823 does not change that: it
// defaults to a no-op, so the only sink is one the caller supplies. Canary,
// rollback, and automatic promotion are explicitly out of scope (P3/P4, and the
// promotion lifecycle itself stays #1568-C's).
//
// Design contract compliance (docs/development/1574-p0-design-contract.md):
//   契約1 evidence provenance  → buildRunEvidence / evidenceTrustLevel
//   契約2 canonical run id     → deriveReviewRunId / deriveFeedbackReviewRunId
//   契約4 content-addressed ID → computeCandidateId (date-independent)
//   契約5 two-stage clustering → buildClusters (stage 1 / stage 2)





// Re-exported so the aggregate's own hashing helpers keep one implementation
// with the candidate id derivation (#1624).


const SHADOW_AGGREGATE_SCHEMA_VERSION = 1;

// The candidate id derivation is NOT owned here: it is the one in
// src/lib/promotion-candidates.mjs (#1624 / 契約4), so that the shadow
// observation and `river promote propose` converge on the SAME id for the same
// evidence. That also fixes the policy version to CANDIDATE_POLICY_VERSION —
// the shadow aggregate does not get a hash namespace of its own.
const SHADOW_AGGREGATE_POLICY_VERSION = (/* unused pure expression or super */ null && (CANDIDATE_POLICY_VERSION));

// Collector identity recorded in every evidence record (契約1).
const COLLECTOR_VERSION = 'river-shadow-aggregate/1';

/** Evidence sources defined by 契約1. Order is meaningful only for docs. */
const EVIDENCE_SOURCES = (/* unused pure expression or super */ null && (['local', 'CI', 'protected-branch', 'human']));

/**
 * The only trust level P1 can emit.
 *
 * Every provenance field this module reads comes from `.river/runs/*.json`,
 * which lives INSIDE the reviewed repository and is writable by the agent
 * under review (see the trust-boundary note on `buildRunRecord` in
 * result-store.mjs — referenced by symbol, not by line, because line numbers
 * here went stale the first time that file grew). A record can
 * therefore claim `evidence_source: 'CI'` and `trusted_by: 'github-actions'`
 * with no verification whatsoever, so honouring that claim would let a forged
 * file mint trusted evidence. P1 closes the promotion path entirely: the
 * verification mechanism for `trusted_by` (CI attestation / signed record) is
 * an explicit 契約1 未決事項 and lands in P2.
 */
const P1_TRUST_LEVEL = 'untrusted';

/** Recurrence threshold for stage-1 clustering (契約5), same default as #1568-A. */
const shadow_aggregate_DEFAULT_MIN_RECURRENCE = 2;

/**
 * Improvement target taxonomy from the #1574 Epic body ("改善対象の分類案").
 * Deliberately distinct from #1568's `proposedTarget` (fixture/rule/skill/...):
 * #1574 selects an *investment surface*, #1568 owns the promotion target.
 */
const TARGET_SURFACE_BY_FEEDBACK_TYPE = {
  duplicate: 'routing',
  out_of_scope: 'context',
  missed_issue: 'judgment',
  accepted_risk: 'judgment',
  false_positive: 'memory',
  not_actionable: 'reviewer',
  unclear: 'reviewer',
};

const OBSERVED_PATTERN_BY_FEEDBACK_TYPE = {
  duplicate: '同一の指摘が複数 skill から重複して出ている',
  out_of_scope: '差分スコープ外の指摘が繰り返し出ている',
  missed_issue: '検出されるべき問題が繰り返し見逃されている',
  accepted_risk: '同じリスクを繰り返し許容している',
  false_positive: '同じ誤検出が繰り返し発生している',
  not_actionable: '指摘が繰り返し実行可能な形になっていない',
  unclear: '指摘の意味が繰り返し伝わっていない',
};

// ---------------------------------------------------------------------------
// Deterministic helpers
// ---------------------------------------------------------------------------

/**
 * Hex sha256 of a string.
 *
 * Exported (#2015) so that content-addressed surfaces added later import this
 * one implementation instead of spelling `createHash('sha256')` again. Two
 * byte-identical private copies already existed (here and in
 * `paired-replay.mjs`); a third would have made the hash a convention rather
 * than a shared function. `paired-replay.mjs` now imports this one.
 *
 * @param {string} input
 * @returns {string} 64 lowercase hex characters
 */
function sha256Hex(input) {
  return (0,external_node_crypto_namespaceObject.createHash)('sha256').update(input).digest('hex');
}

function compareStrings(a, b) {
  const left = a ?? '';
  const right = b ?? '';
  return left < right ? -1 : left > right ? 1 : 0;
}

// ---------------------------------------------------------------------------
// 契約2: canonical review_run_id
// ---------------------------------------------------------------------------

/**
 * Resolve the canonical `review_run_id` of a saved run record.
 *
 * The field is additive and optional (契約2): an explicit `review_run_id`
 * wins, otherwise the existing `runId` is used as the canonical value. No
 * record is rewritten — this is a read-side resolution only.
 *
 * @param {object|null|undefined} record
 * @returns {string|null}
 */
function deriveReviewRunId(record) {
  return (
    nonEmptyString(record?.review_run_id) ??
    nonEmptyString(record?.reviewRunId) ??
    nonEmptyString(record?.runId)
  );
}

/**
 * Resolve the canonical `review_run_id` a feedback entry points at.
 *
 * Unlike run records there is no legacy fallback: historical feedback entries
 * carry no run reference at all, so they simply stay unjoined (and are
 * reported as such) until the field is propagated.
 *
 * @param {object|null|undefined} entry
 * @returns {string|null}
 */
function deriveFeedbackReviewRunId(entry) {
  return nonEmptyString(entry?.review_run_id) ?? nonEmptyString(entry?.reviewRunId);
}

// ---------------------------------------------------------------------------
// 契約1: evidence provenance / trust boundary
// ---------------------------------------------------------------------------

/**
 * Trust level of an evidence record — always `untrusted` in P1.
 *
 * The argument is accepted (and ignored) so the signature stays stable for P2,
 * where a verified `trusted_by` may promote a record. Until that verification
 * exists, no field combination can raise the level: see P1_TRUST_LEVEL.
 *
 * @param {object} [_evidence] self-reported provenance (unverified)
 * @returns {'untrusted'}
 */
function evidenceTrustLevel(_evidence) {
  return P1_TRUST_LEVEL;
}

/**
 * Build the 契約1 provenance record for one saved run.
 *
 * Every field here is SELF-REPORTED by the reviewed repository: `provenance`
 * is read from the run record itself, which the agent under review can write.
 * The record is reproduced as claimed (so a human can inspect it), but it is
 * never used to raise trust — `provenance_verified` is a constant `false` and
 * `trust_level` a constant `untrusted` (see P1_TRUST_LEVEL).
 *
 * `artifact_sha256` is a SELF-DIGEST: it hashes the canonical JSON of the same
 * record it is stored on. It detects accidental drift between copies of one
 * record; it does NOT prove the record is authentic, because whoever can edit
 * the record can recompute the digest.
 *
 * @param {object} record saved run record
 * @param {{ collectorVersion?: string }} [options]
 */
function buildRunEvidence(record, { collectorVersion = COLLECTOR_VERSION } = {}) {
  const provenance = record?.provenance ?? {};
  const source = EVIDENCE_SOURCES.includes(provenance.evidenceSource)
    ? provenance.evidenceSource
    : 'local';
  const evidence = {
    review_run_id: deriveReviewRunId(record),
    // Claimed source. Recorded for observation only — never a trust input.
    evidence_source: source,
    source_commit_sha:
      nonEmptyString(provenance.sourceCommitSha) ?? nonEmptyString(record?.commitSha),
    artifact_sha256: sha256Hex(canonicalJson(record)),
    collector_version: collectorVersion,
    trusted_by: nonEmptyString(provenance.trustedBy),
    generated_by_candidate: provenance.generatedByCandidate === true,
    provenance_verified: false,
  };
  return { ...evidence, trust_level: evidenceTrustLevel(evidence) };
}

// ---------------------------------------------------------------------------
// 契約5: two-stage clustering
// ---------------------------------------------------------------------------

/**
 * Index findings of all runs by fingerprint so stage-2 clustering can attach
 * category / filePath to a feedback entry. Later runs win for the same
 * fingerprint (same convention as diffRunHistory).
 *
 * NOTE: `finding.scope` (the in-diff / pre-existing classification added in
 * #1648) is deliberately NOT read here. The stage-2 axis below is the file the
 * finding was reported on, which is why it is called `filePath` — reusing the
 * name `scope` for it made two unrelated meanings collide. Whether the #1648
 * scope should become an additional clustering axis is left to a later phase.
 *
 * @param {object[]} runRecords
 * @returns {Map<string, { category: string|null, filePath: string|null, review_run_id: string|null }>}
 */
function indexFindingsByFingerprint(runRecords) {
  const index = new Map();
  // Two-key sort: records sharing a timestamp (or missing one) must still have
  // a total order, otherwise "last run wins" depends on directory read order.
  const ordered = [...runRecords].sort(
    (a, b) =>
      compareStrings(a?.timestamp ?? '', b?.timestamp ?? '') ||
      compareStrings(deriveReviewRunId(a), deriveReviewRunId(b))
  );
  for (const record of ordered) {
    const reviewRunId = deriveReviewRunId(record);
    for (const finding of record?.findings ?? []) {
      const fingerprint = nonEmptyString(finding?.fingerprint);
      if (!fingerprint) continue;
      index.set(fingerprint, {
        // `category` is not part of the current finding shape; `ruleId` (set to
        // the emitting skill id by review-engine / local-runner) is what real
        // findings carry today, so it is the working fallback.
        category: nonEmptyString(finding?.category) ?? nonEmptyString(finding?.ruleId),
        filePath: nonEmptyString(finding?.file),
        review_run_id: reviewRunId,
      });
    }
  }
  return index;
}

/**
 * Stage-2 sub-cluster key. `failureMode` is intentionally absent (see below).
 * The third component is the finding's FILE PATH (see indexFindingsByFingerprint),
 * not the #1648 `finding.scope` classification.
 */
function subClusterKeyOf({ fingerprint, category, filePath }) {
  return [
    fingerprint ?? 'no-fingerprint',
    category ?? 'no-category',
    filePath ?? 'no-file-path',
  ].join('::');
}

/**
 * Two-stage clustering (契約5).
 *
 * - Stage 1 detects recurrence on `(skillId, feedbackType)` — byte-identical
 *   key format to #1568-A's clusterKey, so both loops group the same way.
 * - Stage 2 splits a recurring class into cause hypotheses by
 *   fingerprint / category / filePath.
 *
 * `failureMode` is emitted as `null` on purpose: 契約5 defers the failure-mode
 * vocabulary until it has been *observed* in P1, so inventing one here would
 * pre-empt the contract.
 *
 * Eligibility is decided on DISTINCT occurrences, not on row count: several
 * feedback rows sharing one fingerprint are one re-litigated finding, not
 * recurrence (the same defence `reviewPromotionEffectiveness` already applies
 * in src/lib/promotion.mjs). Sub-clusters without a fingerprint, or without
 * `minRecurrence` distinct (run, PR) occurrences, stay visible but carry
 * `experimentEligible: false` and must never feed an experiment or promotion.
 *
 * What "distinct" means widened once a producer for `review_run_id` existed
 * (#1673). The occurrence key is `(review_run_id, pr)`, so with `--run-id`
 * populated two feedback rows on the SAME PR but different saved runs are two
 * occurrences, not one re-litigation. That is intended: a finding that comes
 * back after a revise is exactly the recurrence the Judgment Promotion Loop
 * is looking for. Before the producer existed such rows collapsed onto the PR
 * alone, so the same data can flip `experimentEligible` false -> true when
 * `--run-id` starts being passed. P1/P2 stay observation-only, so nothing is
 * promoted automatically off the back of that.
 *
 * @param {object[]} feedbackEntries
 * @param {{ minRecurrence?: number, findingIndex?: Map<string, object> }} [options]
 */
function buildClusters(
  feedbackEntries,
  { minRecurrence = shadow_aggregate_DEFAULT_MIN_RECURRENCE, findingIndex = new Map() } = {}
) {
  const stage1 = new Map();
  for (const entry of feedbackEntries ?? []) {
    // Key components are used RAW (not trimmed) so the stage-1 clusterKey is
    // byte-identical to #1568-A's (scripts/feedback-rule-candidates.mjs), which
    // is the SSoT for this key. Blank values are skipped as unusable.
    const skillId = nonEmptyString(entry?.skillId) ? entry.skillId : null;
    const feedbackType = nonEmptyString(entry?.feedbackType) ? entry.feedbackType : null;
    if (!skillId || !feedbackType) continue;
    // `accepted` is a positive signal — never an improvement candidate.
    if (feedbackType === 'accepted') continue;
    const clusterKey = `${skillId}::${feedbackType}`;
    if (!stage1.has(clusterKey)) stage1.set(clusterKey, { skillId, feedbackType, entries: [] });
    stage1.get(clusterKey).entries.push(entry);
  }

  const clusters = [];
  for (const [clusterKey, { skillId, feedbackType, entries }] of stage1) {
    if (entries.length < minRecurrence) continue;
    const stage2 = new Map();
    for (const entry of entries) {
      const fingerprint = nonEmptyString(entry?.findingFingerprint);
      const finding = fingerprint ? (findingIndex.get(fingerprint) ?? null) : null;
      const shape = {
        fingerprint,
        category: finding?.category ?? null,
        filePath: finding?.filePath ?? null,
      };
      const key = subClusterKeyOf(shape);
      if (!stage2.has(key)) {
        stage2.set(key, {
          subClusterKey: key,
          ...shape,
          // 契約5 未決事項: the failure-mode vocabulary is decided AFTER P1
          // observation, so P1 records the raw signals and leaves this null.
          failureMode: null,
          evidence: [],
        });
      }
      stage2.get(key).evidence.push(buildFeedbackRef(entry));
    }
    const subClusters = [...stage2.values()]
      .map((sub) => {
        const distinctOccurrenceCount = distinctCount(sub.evidence.map(occurrenceKey));
        return {
          ...sub,
          count: sub.evidence.length,
          // A fingerprint identifies ONE finding, so this is 1 (or 0 when the
          // sub-cluster has no fingerprint) by construction — surfaced so the
          // gap against the raw `count` is visible in the artifact.
          distinctFindingCount: sub.fingerprint == null ? 0 : 1,
          distinctPrCount: distinctCount(sub.evidence.map((ref) => ref.pr)),
          distinctRunCount: distinctCount(sub.evidence.map((ref) => ref.review_run_id)),
          distinctOccurrenceCount,
          experimentEligible: sub.fingerprint != null && distinctOccurrenceCount >= minRecurrence,
          evidence: sortFeedbackRefs(sub.evidence),
        };
      })
      .sort((a, b) => b.count - a.count || compareStrings(a.subClusterKey, b.subClusterKey));
    clusters.push({
      clusterKey,
      skillId,
      feedbackType,
      // Raw row count. Compare against the distinct counters before treating it
      // as recurrence evidence.
      count: entries.length,
      distinctFindingCount: distinctCount(entries.map((e) => e.findingFingerprint)),
      distinctPrCount: distinctCount(entries.map((e) => e.pr)),
      subClusters,
    });
  }
  return clusters.sort((a, b) => b.count - a.count || compareStrings(a.clusterKey, b.clusterKey));
}

/** Count distinct non-null / non-empty values. */
function distinctCount(values) {
  return new Set(values.filter((v) => v != null && v !== '')).size;
}

/**
 * Identify the occurrence a feedback row belongs to. Rows that carry neither a
 * run nor a PR cannot be attributed and return null, so they never count as
 * independent recurrence evidence.
 *
 * Both halves of the key participate, so once `river feedback add --run-id`
 * populates `review_run_id` (#1673) a row with a run but no PR IS attributable
 * and does count, and two rows on one PR from two runs are two occurrences.
 * Intended — see the recurrence note on `buildClusters`. The behaviour here is
 * unchanged; only the data reaching it is richer.
 */
function occurrenceKey(ref) {
  if (ref.review_run_id == null && ref.pr == null) return null;
  return `${ref.review_run_id ?? ''}#${ref.pr ?? ''}`;
}

/**
 * Project one feedback row into the reference stored on a sub-cluster.
 *
 * `skillId` is included so `candidate.sourceFeedbackRefs` is directly usable as
 * the `--input` of `river promote propose`: that command validates every input
 * row with `validateFeedbackEntryShape`, which requires a non-empty skillId,
 * and rejects rows whose `skillId::feedbackType` does not match `--cluster-key`.
 * Without it the shadow → propose hand-off had no working path at all.
 * It is not a hash input (normalizeEvidence ignores it), so the candidate id is
 * unchanged.
 */
function buildFeedbackRef(entry) {
  return {
    review_run_id: deriveFeedbackReviewRunId(entry),
    timestamp: nonEmptyString(entry?.timestamp),
    skillId: nonEmptyString(entry?.skillId),
    feedbackType: nonEmptyString(entry?.feedbackType),
    findingFingerprint: nonEmptyString(entry?.findingFingerprint),
    pr: Number.isInteger(entry?.pr) && entry.pr > 0 ? entry.pr : null,
  };
}

function sortFeedbackRefs(refs) {
  return [...refs].sort(
    (a, b) =>
      compareStrings(a.timestamp, b.timestamp) ||
      compareStrings(a.review_run_id, b.review_run_id) ||
      compareStrings(a.findingFingerprint, b.findingFingerprint) ||
      (a.pr ?? 0) - (b.pr ?? 0)
  );
}

// ---------------------------------------------------------------------------
// 契約4: content-addressed candidate ID
// ---------------------------------------------------------------------------

/**
 * Compute the content-addressed candidate ID for a sub-cluster.
 *
 * This is a thin adapter over the #1624 derivation
 * (`normalizeEvidence` + `computeCandidateContentHash`), NOT a second
 * implementation: the shadow observation and `river promote propose` must mint
 * the SAME `RR-PC-<12 hex>` id from the same evidence, otherwise the loop
 * cannot tell that it is looking at one candidate.
 *
 * Consequences of reusing that contract:
 * - hash inputs are `{ clusterKey, normalized evidence, policyVersion }` only;
 * - `subClusterKey`, `review_run_id` and the generation date are NOT hashed
 *   (two sub-clusters of one cluster already differ by their evidence sets);
 * - evidence is deduplicated and NFC-normalized upstream.
 *
 * @param {{ policyVersion?: string, clusterKey: string, evidence: object[] }} input
 * @returns {{ candidateId: string, contentHash: string, evidenceCount: number }}
 */
function computeCandidateId({
  policyVersion = CANDIDATE_POLICY_VERSION,
  clusterKey,
  evidence,
}) {
  if (!KNOWN_POLICY_VERSIONS.includes(String(policyVersion))) {
    // An arbitrary policy version would let one evidence set mint unlimited
    // ids — the same guard buildProposedCandidate applies.
    throw new Error(
      `Unknown policyVersion "${policyVersion}". Expected one of: ${KNOWN_POLICY_VERSIONS.join(', ')}.`
    );
  }
  const { evidence: normalized } = normalizeEvidence(evidence ?? []);
  const { candidateId, contentHash } = computeCandidateContentHash({
    clusterKey,
    evidence: normalized,
    policyVersion,
  });
  return { candidateId, contentHash, evidenceCount: normalized.length };
}

// ---------------------------------------------------------------------------
// Candidate + aggregate assembly
// ---------------------------------------------------------------------------

/**
 * Select the single sub-cluster P1 turns into a candidate.
 *
 * Preference order: experiment-eligible (fingerprinted) sub-clusters first,
 * then higher evidence count, then lexicographic key for a stable tie-break.
 */
function selectSubCluster(clusters) {
  let best = null;
  for (const cluster of clusters) {
    for (const sub of cluster.subClusters) {
      const candidate = { cluster, sub };
      if (!best) {
        best = candidate;
        continue;
      }
      if (sub.experimentEligible !== best.sub.experimentEligible) {
        if (sub.experimentEligible) best = candidate;
        continue;
      }
      if (sub.count !== best.sub.count) {
        if (sub.count > best.sub.count) best = candidate;
        continue;
      }
      if (compareStrings(sub.subClusterKey, best.sub.subClusterKey) < 0) best = candidate;
    }
  }
  return best;
}

/**
 * Build the shadow ReviewImprovementCandidate for one selected sub-cluster.
 *
 * The candidate is an observation only: `mode: 'shadow'`, `status: 'observed'`,
 * `writeEffects: []`, and a trust block whose `canaryEligible` is hard-wired
 * to `false` in P1 (契約1: candidate adoption requires trusted evidence
 * produced outside the candidate's own write scope — that gate lands in P2+).
 */
function buildShadowCandidate({ cluster, sub, evidenceByRunId, now, policyVersion }) {
  const evidence = sub.evidence;
  const sourceReviewRunIds = [
    ...new Set(evidence.map((ref) => ref.review_run_id).filter(Boolean)),
  ].sort(compareStrings);
  const runEvidence = sourceReviewRunIds
    .map((id) => evidenceByRunId.get(id) ?? null)
    .filter(Boolean);
  const trustedEvidenceCount = runEvidence.filter((e) => e.trust_level === 'trusted').length;
  const reasons = [];
  if (!sub.experimentEligible) {
    reasons.push(
      sub.fingerprint == null
        ? 'finding fingerprint がないため自動実験・昇格の対象にしない（契約5）'
        : `distinct な occurrence が ${sub.distinctOccurrenceCount} 件しかなく反復証拠として不足（契約5）`
    );
  }
  reasons.push(
    'saved run の provenance は被レビュー側が書き換え可能で未検証のため、すべて untrusted 扱い（契約1）'
  );
  reasons.push('P1 は shadow 観測のみで canary へ進まない（実装順 P3 以降）');

  const { candidateId, contentHash, evidenceCount } = computeCandidateId({
    policyVersion,
    clusterKey: cluster.clusterKey,
    evidence,
  });

  return {
    schemaVersion: SHADOW_AGGREGATE_SCHEMA_VERSION,
    candidateId,
    // Persisted so a reader can re-derive and verify the 12-hex id instead of
    // trusting it (same rationale as promotion-candidates.mjs).
    contentHash,
    uniqueEvidenceCount: evidenceCount,
    policyVersion,
    createdAt: now.toISOString(),
    mode: 'shadow',
    status: 'observed',
    clusterKey: cluster.clusterKey,
    subClusterKey: sub.subClusterKey,
    skillId: cluster.skillId,
    feedbackType: cluster.feedbackType,
    observedPattern:
      OBSERVED_PATTERN_BY_FEEDBACK_TYPE[cluster.feedbackType] ??
      '同種の feedback が繰り返し発生している',
    // 1 candidate = 1 hypothesis. In P1 the hypothesis is not asserted
    // automatically — a human writes it from the observed cluster.
    causeHypothesis: null,
    targetSurface: TARGET_SURFACE_BY_FEEDBACK_TYPE[cluster.feedbackType] ?? null,
    candidateType: sub.experimentEligible ? 'experiment_candidate' : 'observation_only',
    failureMode: sub.failureMode,
    // Raw row counts. `distinct*` below is what recurrence judgements must use.
    recurrenceCount: cluster.count,
    subClusterCount: sub.count,
    distinctFindingCount: sub.distinctFindingCount,
    distinctPrCount: sub.distinctPrCount,
    distinctRunCount: sub.distinctRunCount,
    distinctOccurrenceCount: sub.distinctOccurrenceCount,
    sourceReviewRunIds,
    sourceFeedbackRefs: evidence,
    evidence: runEvidence,
    trust: {
      trustedEvidenceCount,
      untrustedEvidenceCount: runEvidence.length - trustedEvidenceCount,
      // "Cannot be traced to a saved run" — which is a missing id OR an id
      // that resolves to no evidence record. Counting only the missing ones
      // under-reports the moment a producer exists (#1673): a typo'd or
      // pruned `--run-id` would be silently counted as joined here while
      // `join.unjoinedFeedbackCount` counts it as unjoined, so the two
      // numbers in one artifact contradicted each other.
      unjoinedEvidenceCount: evidence.filter(
        (ref) => !ref.review_run_id || !evidenceByRunId.has(ref.review_run_id)
      ).length,
      canaryEligible: false,
      reasons,
    },
    experimentEligible: sub.experimentEligible,
    requiresHumanApproval: true,
    autoActions: ['observe'],
    // Explicit, machine-checkable statement that P1 mutates nothing.
    writeEffects: [],
  };
}

/**
 * Build the read-only shadow aggregate over completed runs and feedback.
 *
 * Pure function: no I/O, no `Date.now()` (the clock is injected), and stable
 * ordering everywhere, so the same inputs always produce a byte-identical
 * artifact regardless of input order.
 *
 * @param {{
 *   runRecords?: object[],
 *   feedbackEntries?: object[],
 *   now?: Date,
 *   minRecurrence?: number,
 *   month?: string|null,
 *   policyVersion?: string,
 *   collectorVersion?: string,
 *   warn?: (msg: string) => void,
 * }} [options]
 *
 * `warn` is the sink for feedback fingerprints that join to no saved finding
 * (#1823 残件2). It defaults to a NO-OP, not `console.warn`, so this module
 * keeps the "no process side effects at all" property stated at the top of the
 * file — the same contract as `listFeedbackEntries` (src/lib/feedback.mjs).
 * The CLI wires it to `console.warn`; the same information is also recorded in
 * `join.unmatchedFindingFingerprints`, so a caller that leaves the sink unwired
 * still has it in the artifact.
 */
function buildShadowAggregate({
  runRecords = [],
  feedbackEntries = [],
  now = new Date(),
  minRecurrence = shadow_aggregate_DEFAULT_MIN_RECURRENCE,
  month = null,
  policyVersion = SHADOW_AGGREGATE_POLICY_VERSION,
  collectorVersion = COLLECTOR_VERSION,
  warn = () => {},
} = {}) {
  // `--month` scopes BOTH sides of the aggregate. Filtering only the feedback
  // would silently mix a whole run history into a one-month report.
  const scopedRuns = month
    ? runRecords.filter((record) => String(record?.timestamp ?? '').slice(0, 7) === month)
    : [...runRecords];
  const scopedFeedback = month
    ? (feedbackEntries ?? []).filter(
        (entry) => String(entry?.timestamp ?? '').slice(0, 7) === month
      )
    : [...(feedbackEntries ?? [])];

  const runEvidence = scopedRuns
    .map((record) => buildRunEvidence(record, { collectorVersion }))
    .sort(
      (a, b) =>
        compareStrings(a.review_run_id, b.review_run_id) ||
        compareStrings(a.artifact_sha256, b.artifact_sha256)
    );
  // Two records can claim the same review_run_id (the id is self-reported and
  // the store is writable). Resolve deterministically — lowest artifact_sha256
  // wins — instead of letting directory read order decide, and surface the
  // collision so a human can investigate.
  const evidenceByRunId = new Map();
  const duplicateReviewRunIds = new Set();
  for (const evidence of runEvidence) {
    if (!evidence.review_run_id) continue;
    if (evidenceByRunId.has(evidence.review_run_id)) {
      duplicateReviewRunIds.add(evidence.review_run_id);
      continue; // first wins; runEvidence is already sorted by (id, sha256)
    }
    evidenceByRunId.set(evidence.review_run_id, evidence);
  }
  const trustedRunCount = runEvidence.filter((e) => e.trust_level === 'trusted').length;

  const findingIndex = indexFindingsByFingerprint(scopedRuns);
  const clusters = buildClusters(scopedFeedback, { minRecurrence, findingIndex });

  // #1823 残件2: a `findingFingerprint` that joins to no saved finding is NOT
  // dropped — it still forms its own stage-2 sub-cluster, just with
  // `no-category` / `no-file-path`, and (with enough distinct occurrences) can
  // still mint a candidate under a DIFFERENT candidateId than the same feedback
  // recorded with the matching value. Nothing in the pre-#1823 output said so.
  // The most common cause is a v2 hex copied out of `river review --debug`,
  // which `classifyFingerprintAlgo` can name exactly because the saved records
  // carry `fingerprintV2` next to `fingerprint`.
  const scopedFindings = scopedRuns.flatMap((record) => record?.findings ?? []);
  const unmatched = new Map(); // fingerprint -> 'v2' | null
  for (const entry of scopedFeedback) {
    const fingerprint = nonEmptyString(entry?.findingFingerprint);
    if (!fingerprint || findingIndex.has(fingerprint)) continue;
    if (unmatched.has(fingerprint)) continue;
    const algo = classifyFingerprintAlgo(fingerprint, scopedFindings);
    unmatched.set(fingerprint, algo === 'v2' ? 'v2' : null);
  }
  const unmatchedFindingFingerprints = [...unmatched.keys()].sort(compareStrings);
  const v2FindingFingerprints = unmatchedFindingFingerprints.filter(
    (fp) => unmatched.get(fp) === 'v2'
  );
  // Sorted first so the sink sees a deterministic order, matching the artifact.
  for (const fingerprint of unmatchedFindingFingerprints) {
    warn(
      formatUnmatchedFeedbackFingerprintWarning({
        fingerprint,
        likelyAlgo: unmatched.get(fingerprint),
      })
    );
  }

  const joinedFeedbackCount = scopedFeedback.filter((entry) => {
    const id = deriveFeedbackReviewRunId(entry);
    return id != null && evidenceByRunId.has(id);
  }).length;

  const selected = selectSubCluster(clusters);
  const candidate = selected
    ? buildShadowCandidate({ ...selected, evidenceByRunId, now, policyVersion })
    : null;

  return {
    schemaVersion: SHADOW_AGGREGATE_SCHEMA_VERSION,
    generatedAt: now.toISOString(),
    mode: 'shadow',
    readOnly: true,
    policyVersion,
    collectorVersion,
    inputs: {
      // Counts are POST-`--month` scoping (see scopedRuns / scopedFeedback).
      runCount: scopedRuns.length,
      feedbackCount: scopedFeedback.length,
      minRecurrence,
      month,
    },
    evidence: {
      runs: runEvidence,
      trustedRunCount,
      untrustedRunCount: runEvidence.length - trustedRunCount,
    },
    join: {
      // 契約2 propagation coverage: how much feedback can already be traced
      // back to a saved run through the canonical review_run_id.
      joinedFeedbackCount,
      unjoinedFeedbackCount: scopedFeedback.length - joinedFeedbackCount,
      runIdsWithEvidence: [...evidenceByRunId.keys()].sort(compareStrings),
      duplicateReviewRunIds: [...duplicateReviewRunIds].sort(compareStrings),
      // #1823 残件2. Distinct from `unjoinedFeedbackCount`, which is the
      // review_run_id join (契約2): a row can join on run id and still name a
      // fingerprint no finding has.
      unmatchedFindingFingerprints,
      v2FindingFingerprints,
    },
    clusters,
    candidate,
  };
}

/**
 * Render the aggregate as Markdown for human review (`--output text`).
 */
function formatShadowAggregateMarkdown(aggregate) {
  const lines = ['## Shadow aggregate (read-only)', ''];
  lines.push(`| Item | Value |`);
  lines.push(`|---|---|`);
  lines.push(`| Generated at | ${aggregate.generatedAt} |`);
  lines.push(`| Policy version | ${aggregate.policyVersion} |`);
  lines.push(`| Month scope | ${aggregate.inputs.month ?? '(all)'} |`);
  lines.push(`| Runs | ${aggregate.inputs.runCount} |`);
  lines.push(
    `| Untrusted evidence | ${aggregate.evidence.untrustedRunCount} / ${aggregate.evidence.runs.length}（P1 は全件 untrusted） |`
  );
  lines.push(`| Feedback entries | ${aggregate.inputs.feedbackCount} |`);
  lines.push(
    `| Feedback joined to a run | ${aggregate.join.joinedFeedbackCount} / ${aggregate.inputs.feedbackCount} |`
  );
  lines.push(`| Duplicate review_run_id | ${aggregate.join.duplicateReviewRunIds.length} |`);
  lines.push(
    `| Unmatched findingFingerprint | ${aggregate.join.unmatchedFindingFingerprints.length} |`
  );
  lines.push(`| Recurring clusters | ${aggregate.clusters.length} |`);
  lines.push('');

  if (aggregate.join.duplicateReviewRunIds.length) {
    lines.push(
      `⚠️ 同一 review_run_id を名乗る run が複数あります: ${aggregate.join.duplicateReviewRunIds
        .map((id) => `\`${id}\``)
        .join(', ')}`
    );
    lines.push('');
  }

  // #1823 残件2: an unmatched fingerprint still clusters, so it has to be
  // called out here — the cluster list below looks perfectly healthy.
  if (aggregate.join.unmatchedFindingFingerprints.length) {
    const v2 = new Set(aggregate.join.v2FindingFingerprints);
    lines.push(
      '⚠️ どの run の finding にも一致しない findingFingerprint があります（独立した sub-cluster を作ります）:'
    );
    for (const fingerprint of aggregate.join.unmatchedFindingFingerprints) {
      lines.push(
        `- \`${fingerprint}\`` +
          (v2.has(fingerprint)
            ? '（保存済み finding の **v2**（行アンカー）値です。feedback の join は v1 で行うため一致しません）'
            : '')
      );
    }
    lines.push('');
  }

  if (aggregate.clusters.length) {
    lines.push('### Clusters (stage 1 → stage 2)');
    for (const cluster of aggregate.clusters) {
      lines.push(
        `- \`${cluster.clusterKey}\`: ${cluster.count} 件（distinct finding ${cluster.distinctFindingCount} / distinct PR ${cluster.distinctPrCount}）`
      );
      for (const sub of cluster.subClusters) {
        const eligible = sub.experimentEligible ? 'experiment-eligible' : 'observation-only';
        lines.push(
          `  - \`${sub.subClusterKey}\`: ${sub.count} 件 / distinct occurrence ${sub.distinctOccurrenceCount} (${eligible})`
        );
      }
    }
    lines.push('');
  }

  if (aggregate.candidate) {
    const c = aggregate.candidate;
    lines.push('### Candidate (shadow, no side effects)');
    lines.push(`- id: \`${c.candidateId}\``);
    lines.push(`- cluster: \`${c.clusterKey}\` → \`${c.subClusterKey}\``);
    lines.push(`- targetSurface: ${c.targetSurface ?? '(未判定)'}`);
    lines.push(`- observedPattern: ${c.observedPattern}`);
    lines.push(`- canaryEligible: ${c.trust.canaryEligible}`);
    for (const reason of c.trust.reasons) lines.push(`  - ${reason}`);
    lines.push('');
  } else {
    lines.push('No recurring cluster reached the threshold — no candidate generated.');
    lines.push('');
  }

  lines.push(
    'このコマンドは読み取り専用です。Skill / Rule / Riverbed / gate / PR には一切書き込みません。'
  );
  return lines.join('\n');
}

;// CONCATENATED MODULE: ./src/lib/qa-evidence-junit.mjs
// QA evidence writers: an unfilled skeleton, and a conversion from JUnit XML.
//
// Both produce evidence for docs/development/qa-evidence-contract.md (§N below points there) and
// leave every field the consumer must self-report unfilled: `expected`, `basis`, `command`,
// `exitCode`, `execution.runner` and `environment.os` are left out or null. They are
// recorded only when supplied (the skeleton takes only `expected`), and never inferred.
// `assertions` stays null, so no output is counted as verified.
// Each output is checked with `checkQaEvidence` before it is returned.
//
// The JUnit reader handles only the elements a JUnit report needs (testsuites / testsuite /
// testcase / failure / error / skipped). It refuses DOCTYPE and entity declarations instead of
// expanding them, and returns errors instead of throwing.



const JUNIT_LIMITS = Object.freeze({
  bytes: 16_777_216,
  depth: 64,
  testcases: 100_000,
  // Each testcase keeps its own `suite > ... > name` string, so suite names are bounded by
  // length and the strings by their sum; otherwise a long suite name copied into every
  // testcase exhausts the heap well inside the byte limit.
  nameLength: 1_024,
  fullNameChars: 16_777_216,
  mappingBytes: 2_097_152,
  mappingEntries: 1_000,
  mappingEntryLength: 1_024,
  expectedValueLength: 4_096,
  // Mapping entries times testcases: every entry is compared with every testcase.
  matchPairs: 10_000_000,
  acceptanceCriteria: 200,
  gapItems: 100,
  gapItemLength: 2_048,
  // §2.1: the attempt `command` length and the `exitCode` range.
  environmentLabelLength: 128,
  commandLength: 8_192,
  exitCodeMin: -2_147_483_648,
  exitCodeMax: 4_294_967_295,
});

const JUNIT_ARTIFACT_ID = 'junit';

const SUITE_ELEMENTS = new Set(['testsuites', 'testsuite']);
const OUTCOME_RANK = Object.freeze({ pass: 0, skipped: 1, failure: 2, error: 3 });
// testcase status / result values that mean the test ran (GoogleTest: status="run",
// result="completed"). Any other value keeps the testcase from counting as PASS.
const RAN_VALUES = new Set(['run', 'ran', 'pass', 'passed', 'success', 'successful', 'completed']);
const RFC3339_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/i;
const NAME_START = /[A-Za-z_:]/;
const NAME_CHAR = /[-A-Za-z0-9._:]/;
const NAMED_ENTITIES = Object.freeze({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" });
const EXIT_CODE_SOURCE = 'JUnit XML does not record the exit code';
const GIVEN_EXIT_CODE_SOURCE =
  'Given by the caller as the exit code of the whole test run, not of this AC';
const SUITE_SEPARATOR = ' > ';

const failure = (code, message) => ({ ok: false, errors: [{ code, message }] });
const qa_evidence_junit_isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function isRfc3339WithOffset(value) {
  if (
    typeof value !== 'string' ||
    !RFC3339_WITH_OFFSET.test(value) ||
    Number.isNaN(Date.parse(value))
  ) {
    return false;
  }
  // Date.parse can roll February 30 into March. Round-trip only the written
  // date at UTC midnight: the original offset can legitimately cross midnight.
  const date = value.slice(0, 10);
  const midnight = new Date(date);
  return !Number.isNaN(midnight.getTime()) && midnight.toISOString().slice(0, 10) === date;
}

/** An attempt `command`: not blank and at most `commandLength` code points, as the schema counts. */
const isValidCommand = (value) =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  [...value].length <= JUNIT_LIMITS.commandLength;

const isValidEnvironmentLabel = (value) =>
  typeof value === 'string' &&
  value.trim() !== '' &&
  [...value].length <= JUNIT_LIMITS.environmentLabelLength;

/** An attempt `exitCode`: an integer in the §2.1 range. */
const isValidExitCode = (value) =>
  Number.isInteger(value) && value >= JUNIT_LIMITS.exitCodeMin && value <= JUNIT_LIMITS.exitCodeMax;

function decodeEntities(raw) {
  let out = '';
  let index = 0;
  while (index < raw.length) {
    const amp = raw.indexOf('&', index);
    if (amp === -1) return out + raw.slice(index);
    out += raw.slice(index, amp);
    const semi = raw.indexOf(';', amp);
    if (semi === -1) return null;
    const entity = raw.slice(amp + 1, semi);
    let decoded;
    if (/^#[0-9]{1,7}$/.test(entity)) decoded = Number.parseInt(entity.slice(1), 10);
    else if (/^#x[0-9A-Fa-f]{1,6}$/.test(entity)) decoded = Number.parseInt(entity.slice(2), 16);
    else if (Object.hasOwn(NAMED_ENTITIES, entity)) decoded = NAMED_ENTITIES[entity];
    else return null;
    if (typeof decoded === 'number') {
      if (decoded === 0 || decoded > 0x10ffff || (decoded >= 0xd800 && decoded <= 0xdfff)) {
        return null;
      }
      decoded = String.fromCodePoint(decoded);
    }
    out += decoded;
    index = semi + 1;
  }
  return out;
}

function readName(xml, start) {
  if (start >= xml.length || !NAME_START.test(xml[start])) return null;
  let end = start + 1;
  while (end < xml.length && NAME_CHAR.test(xml[end])) end += 1;
  return xml.slice(start, end);
}

function skipSpace(xml, index) {
  let at = index;
  while (at < xml.length && /\s/.test(xml[at])) at += 1;
  return at;
}

// Parses one start or empty-element tag beginning at `<`. Returns null when it is malformed.
function readStartTag(xml, start) {
  const name = readName(xml, start + 1);
  if (name === null) return null;
  const attributes = new Map();
  let at = start + 1 + name.length;
  for (;;) {
    const before = at;
    at = skipSpace(xml, at);
    if (xml.startsWith('/>', at)) return { name, attributes, selfClosing: true, end: at + 2 };
    if (xml[at] === '>') return { name, attributes, selfClosing: false, end: at + 1 };
    if (at === before) return null;
    const attribute = readName(xml, at);
    if (attribute === null || attributes.has(attribute)) return null;
    at = skipSpace(xml, at + attribute.length);
    if (xml[at] !== '=') return null;
    at = skipSpace(xml, at + 1);
    const quote = xml[at];
    if (quote !== '"' && quote !== "'") return null;
    const close = xml.indexOf(quote, at + 1);
    if (close === -1) return null;
    const raw = xml.slice(at + 1, close);
    if (raw.includes('<')) return null;
    const value = decodeEntities(raw);
    if (value === null) return null;
    attributes.set(attribute, value);
    at = close + 1;
  }
}

/**
 * Read the testcases of a JUnit XML report. Never throws.
 *
 * @param {string | Buffer} input
 * @returns {{ ok: true, testcases: Array<{ name: string, fullName: string,
 *   outcome: 'pass' | 'failure' | 'error' | 'skipped', startedAt: string | null }> }
 *   | { ok: false, errors: Array<{ code: string, message: string }> }}
 */
function parseJunitXml(input) {
  if (typeof input !== 'string' && !Buffer.isBuffer(input)) {
    return failure('JUNIT_INPUT_INVALID', 'JUnit input must be a string or a Buffer');
  }
  const bytes = typeof input === 'string' ? Buffer.byteLength(input, 'utf8') : input.length;
  if (bytes > JUNIT_LIMITS.bytes) {
    return failure('JUNIT_TOO_LARGE', `JUnit XML is larger than ${JUNIT_LIMITS.bytes} bytes`);
  }
  const text = typeof input === 'string' ? input : input.toString('utf8');
  const xml = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const malformed = (at) =>
    failure('JUNIT_MALFORMED', `JUnit XML is not well-formed near offset ${at}`);

  const nameTooLong = () =>
    failure(
      'JUNIT_TOO_LARGE',
      `A testsuite or testcase name is longer than ${JUNIT_LIMITS.nameLength} characters`
    );

  const stack = [];
  const testcases = [];
  let fullNameChars = 0;
  let rootSeen = false;
  let index = 0;
  while (index < xml.length) {
    const lt = xml.indexOf('<', index);
    if (lt === -1) {
      if (stack.length === 0 && xml.slice(index).trim() !== '') return malformed(index);
      break;
    }
    if (stack.length === 0 && xml.slice(index, lt).trim() !== '') return malformed(index);
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      if (end === -1) return malformed(lt);
      index = end + 3;
      continue;
    }
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      if (stack.length === 0 || end === -1) return malformed(lt);
      index = end + 3;
      continue;
    }
    if (xml.startsWith('<!', lt)) {
      return failure(
        'JUNIT_DOCTYPE_REJECTED',
        'JUnit XML must not contain DOCTYPE or other declarations; entities are not expanded'
      );
    }
    if (xml.startsWith('<?', lt)) {
      const end = xml.indexOf('?>', lt + 2);
      if (end === -1) return malformed(lt);
      index = end + 2;
      continue;
    }
    if (xml[lt + 1] === '/') {
      const name = readName(xml, lt + 2);
      const end = name === null ? -1 : skipSpace(xml, lt + 2 + name.length);
      if (name === null || xml[end] !== '>' || stack.at(-1)?.name !== name) return malformed(lt);
      const closed = stack.pop();
      if (closed.testcase) testcases.push(closed.testcase);
      index = end + 1;
      continue;
    }

    const tag = readStartTag(xml, lt);
    if (tag === null) return malformed(lt);
    if (stack.length === 0) {
      if (rootSeen || (tag.name !== 'testsuites' && tag.name !== 'testsuite')) {
        return failure('JUNIT_MALFORMED', 'The root element must be <testsuites> or <testsuite>');
      }
      rootSeen = true;
    }
    if (stack.length >= JUNIT_LIMITS.depth) {
      return failure('JUNIT_TOO_LARGE', `JUnit XML nests deeper than ${JUNIT_LIMITS.depth}`);
    }
    const parent = stack.at(-1);
    const frame = {
      name: tag.name,
      suites: parent?.suites ?? [],
      startedAt: parent?.startedAt,
      suite: parent?.suite ?? null,
    };
    if (SUITE_ELEMENTS.has(tag.name)) frame.suite = { failed: false, parent: frame.suite };
    if (tag.name === 'testsuite') {
      const suiteName = tag.attributes.get('name');
      if (suiteName && suiteName.length > JUNIT_LIMITS.nameLength) return nameTooLong();
      if (suiteName) frame.suites = [...frame.suites, suiteName];
      const timestamp = tag.attributes.get('timestamp');
      if (isRfc3339WithOffset(timestamp)) frame.startedAt = timestamp;
    } else if (tag.name === 'testcase') {
      if (testcases.length >= JUNIT_LIMITS.testcases) {
        return failure(
          'JUNIT_TOO_LARGE',
          `JUnit XML has more than ${JUNIT_LIMITS.testcases} testcases`
        );
      }
      const name = tag.attributes.get('name') ?? '';
      if (name.length > JUNIT_LIMITS.nameLength) return nameTooLong();
      const fullName = [...frame.suites, name].join(SUITE_SEPARATOR);
      fullNameChars += fullName.length;
      if (fullNameChars > JUNIT_LIMITS.fullNameChars) {
        return failure(
          'JUNIT_TOO_LARGE',
          `The testcase names add up to more than ${JUNIT_LIMITS.fullNameChars} characters`
        );
      }
      // A status / result attribute that does not say the test ran and passed (GoogleTest writes
      // status="notrun", result="suppressed" / "skipped") never lets the testcase count as PASS.
      const declared = ['status', 'result']
        .map((key) => tag.attributes.get(key))
        .filter((value) => value !== undefined);
      const notRun = declared.some((value) => !RAN_VALUES.has(value.trim().toLowerCase()));
      frame.testcase = {
        name,
        fullName,
        outcome: notRun ? 'skipped' : 'pass',
        startedAt: frame.startedAt ?? null,
        suite: frame.suite,
      };
    } else if (OUTCOME_RANK[tag.name] !== undefined && tag.name !== 'pass') {
      if (parent?.testcase) {
        if (OUTCOME_RANK[tag.name] > OUTCOME_RANK[parent.testcase.outcome]) {
          parent.testcase.outcome = tag.name;
        }
      } else if (SUITE_ELEMENTS.has(parent?.name) && tag.name !== 'skipped') {
        parent.suite.failed = true;
      }
    }
    if (tag.selfClosing) {
      if (frame.testcase) testcases.push(frame.testcase);
    } else stack.push(frame);
    index = tag.end;
  }
  if (!rootSeen || stack.length > 0) return malformed(xml.length);
  // A <failure> / <error> directly under a suite (for example a failed setup hook) fails every
  // testcase in that suite, wherever it appears among them.
  return {
    ok: true,
    testcases: testcases.map(({ suite, ...testcase }) => {
      for (let ref = suite; ref !== null; ref = ref.parent) {
        if (ref.failed) {
          const outcome = testcase.outcome === 'error' ? 'error' : 'failure';
          return { ...testcase, outcome, suiteFailed: true };
        }
      }
      return testcase;
    }),
  };
}

// `*` matches any run of characters; everything else matches itself.
function globMatches(pattern, text) {
  let p = 0;
  let t = 0;
  let star = -1;
  let resume = 0;
  while (t < text.length) {
    if (p < pattern.length && pattern[p] !== '*' && pattern[p] === text[t]) {
      p += 1;
      t += 1;
    } else if (p < pattern.length && pattern[p] === '*') {
      star = p;
      p += 1;
      resume = t;
    } else if (star !== -1) {
      p = star + 1;
      resume += 1;
      t = resume;
    } else return false;
  }
  while (p < pattern.length && pattern[p] === '*') p += 1;
  return p === pattern.length;
}

function entryMatches(entry, testcase) {
  if (typeof entry === 'string') return entry === testcase.name || entry === testcase.fullName;
  return globMatches(entry.glob, testcase.name) || globMatches(entry.glob, testcase.fullName);
}

const describeEntry = (entry) => (typeof entry === 'string' ? entry : `glob ${entry.glob}`);

const CRITERION_KEYS = new Set(['tests', 'expected', 'basis']);
const EXPECTED_KEYS = new Set(['value', 'source', 'sourcePath']);
const onlyKeys = (value, keys) => Object.keys(value).every((key) => keys.has(key));

// An AC maps to its tests, or to an object that also holds the caller's claims about it.
const testsOf = (value) => (qa_evidence_junit_isObject(value) ? value.tests : value);

// Why the claims of an AC are refused, or null.
function claimsProblem({ expected, basis }) {
  if (basis !== undefined && !BASIS_VALUES.has(basis)) {
    return `basis must be one of ${[...BASIS_VALUES].join(', ')}`;
  }
  if (expected === undefined) return null;
  if (!qa_evidence_junit_isObject(expected) || !onlyKeys(expected, EXPECTED_KEYS)) {
    return `expected must be an object with only ${[...EXPECTED_KEYS].join(', ')}`;
  }
  const { value, source, sourcePath } = expected;
  if (
    typeof value !== 'string' ||
    value.trim() === '' ||
    [...value].length > JUNIT_LIMITS.expectedValueLength
  ) {
    return `expected.value must be a non-blank string of at most ${JUNIT_LIMITS.expectedValueLength} characters`;
  }
  if (source !== undefined && !SOURCE_VALUES.has(source)) {
    return `expected.source must be one of ${[...SOURCE_VALUES].join(', ')}`;
  }
  if (sourcePath !== undefined && (source === undefined || isArtifactPathRejected(sourcePath))) {
    return 'expected.sourcePath needs expected.source and a relative path the audit can read';
  }
  return null;
}

function normalizeMapping(mapping) {
  if (!qa_evidence_junit_isObject(mapping)) {
    return failure('JUNIT_MAPPING_INVALID', 'The mapping must be an object of AC id to entries');
  }
  const keys = Object.keys(mapping);
  if (keys.length === 0 || keys.length > JUNIT_LIMITS.acceptanceCriteria) {
    return failure(
      'JUNIT_MAPPING_INVALID',
      `The mapping must name 1 to ${JUNIT_LIMITS.acceptanceCriteria} acceptance criteria`
    );
  }
  const criteria = [];
  const seen = new Set();
  const total = keys.reduce(
    (sum, key) => sum + (Array.isArray(testsOf(mapping[key])) ? testsOf(mapping[key]).length : 0),
    0
  );
  if (total > JUNIT_LIMITS.mappingEntries) {
    return failure(
      'JUNIT_MAPPING_INVALID',
      `The mapping has more than ${JUNIT_LIMITS.mappingEntries} entries in total`
    );
  }
  for (const key of keys) {
    const acId = normalizeQaId(key);
    if (acId === null || seen.has(acId)) {
      return failure('JUNIT_MAPPING_INVALID', `Invalid or duplicate AC id in the mapping: ${key}`);
    }
    seen.add(acId);
    const claims = qa_evidence_junit_isObject(mapping[key]) ? mapping[key] : {};
    if (!onlyKeys(claims, CRITERION_KEYS)) {
      return failure(
        'JUNIT_MAPPING_INVALID',
        `The object for ${acId} can have only ${[...CRITERION_KEYS].join(', ')}`
      );
    }
    const problem = claimsProblem(claims);
    if (problem !== null) return failure('JUNIT_MAPPING_INVALID', `${acId}: ${problem}`);
    const entries = testsOf(mapping[key]);
    const valid =
      Array.isArray(entries) &&
      entries.every((entry) => {
        const text = typeof entry === 'string' ? entry : qa_evidence_junit_isObject(entry) ? entry.glob : undefined;
        const shapeOk =
          typeof entry === 'string' || (qa_evidence_junit_isObject(entry) && Object.keys(entry).length === 1);
        return (
          shapeOk &&
          typeof text === 'string' &&
          text !== '' &&
          text.length <= JUNIT_LIMITS.mappingEntryLength
        );
      });
    if (!valid) {
      return failure(
        'JUNIT_MAPPING_INVALID',
        `Entries for ${acId} (the array, or \`tests\` in the object form) must be an array of ` +
          'test names or { "glob": "..." } objects'
      );
    }
    criteria.push({ acId, entries, expected: claims.expected, basis: claims.basis });
  }
  return { ok: true, criteria };
}

function validated(evidence) {
  const checked = checkQaEvidence(JSON.stringify(evidence), {
    population: determineAcPopulation(null),
  });
  if (!checked.accepted) {
    return {
      ok: false,
      errors: checked.violations.map(({ code, path }) => ({
        code,
        message: `The generated evidence is rejected by the validator at ${path || '/'}`,
      })),
    };
  }
  return { ok: true, evidence };
}

function boundedGaps(items) {
  const clipped = items.map((item) =>
    item.length > JUNIT_LIMITS.gapItemLength
      ? `${item.slice(0, JUNIT_LIMITS.gapItemLength - 3)}...`
      : item
  );
  if (clipped.length <= JUNIT_LIMITS.gapItems) return clipped;
  const kept = clipped.slice(0, JUNIT_LIMITS.gapItems - 1);
  kept.push(`${clipped.length - kept.length} more gap items were omitted`);
  return kept;
}

function targetFor(repository, subjectRevision, acIds) {
  return {
    repository,
    subjectRevision:
      typeof subjectRevision === 'string' ? subjectRevision.toLowerCase() : subjectRevision,
    acceptanceCriteria: acIds.map((id) => ({ id })),
  };
}

// One artifact per distinct `expected.sourcePath`, keyed by that path.
function readSourceRefs(criteria, readSource) {
  const sourceRefs = new Map();
  for (const { expected } of criteria) {
    const path = expected?.sourcePath;
    if (path === undefined || sourceRefs.has(path)) continue;
    let sha256;
    try {
      sha256 = sha256Hex(readSource(path));
    } catch (error) {
      return failure(
        'JUNIT_SOURCE_UNREADABLE',
        `Cannot read expected.sourcePath: ${error.message}`
      );
    }
    const id = `expected-source-${sourceRefs.size + 1}`;
    sourceRefs.set(path, { id, root: 'repository', path, sha256 });
  }
  return { ok: true, sourceRefs };
}

function targetWithExpected(repository, subjectRevision, criteria, sourceRefs) {
  const target = targetFor(
    repository,
    subjectRevision,
    criteria.map(({ acId }) => acId)
  );
  criteria.forEach(({ expected }, index) => {
    if (expected === undefined) return;
    const { sourcePath, ...given } = expected;
    target.acceptanceCriteria[index].expected =
      sourcePath === undefined ? given : { ...given, sourceRef: sourceRefs.get(sourcePath).id };
  });
  return target;
}

function buildSkeletonFromMapping({ repository, subjectRevision, mapping, readSource }) {
  const normalized = normalizeMapping(mapping);
  if (!normalized.ok) return normalized;
  const { criteria } = normalized;
  const sources = readSourceRefs(criteria, readSource);
  if (!sources.ok) return sources;
  const { sourceRefs } = sources;
  return validated({
    schemaVersion: '1',
    target: targetWithExpected(repository, subjectRevision, criteria, sourceRefs),
    verification: criteria.map(({ acId }) => ({ acId, status: 'NOT_RUN' })),
    ...(sourceRefs.size === 0 ? {} : { artifacts: { refs: [...sourceRefs.values()] } }),
    gaps: {
      items: boundedGaps([
        'Skeleton from the mapping: no QA result is recorded yet, and no test report was read. ' +
          'Fill each AC with its status, basis, attempts or notRunReason, any missing expected ' +
          'value and source, and execution.runner and environment.os.' +
          (criteria.some(({ basis }) => basis !== undefined)
            ? ' The basis in the mapping is not recorded, because no AC has run.'
            : ''),
        ...criteria.map(({ acId, entries }) =>
          entries.length === 0
            ? `${acId}: NOT_RUN. no test is mapped`
            : `${acId}: NOT_RUN. mapped tests: ${entries.map(describeEntry).join('; ')}`
        ),
      ]),
    },
  });
}

/**
 * Evidence with every AC `NOT_RUN`. The ACs come from `acIds`, or from `mapping` (the one
 * `convertJunitToQaEvidence` takes), whose tests go to `gaps` and whose `expected` is kept.
 *
 * @param {{ repository: string, subjectRevision: string, acIds?: string[], mapping?: object,
 *   readSource?: (path: string) => Buffer }} input
 */
function buildQaEvidenceSkeleton({
  repository,
  subjectRevision,
  acIds,
  mapping,
  readSource,
}) {
  if (mapping !== undefined) {
    return buildSkeletonFromMapping({ repository, subjectRevision, mapping, readSource });
  }
  if (
    !Array.isArray(acIds) ||
    acIds.length === 0 ||
    acIds.length > JUNIT_LIMITS.acceptanceCriteria
  ) {
    return failure(
      'SKELETON_AC_INVALID',
      `Give 1 to ${JUNIT_LIMITS.acceptanceCriteria} acceptance criterion ids`
    );
  }
  const ids = [];
  for (const raw of acIds) {
    const id = normalizeQaId(raw);
    if (id === null || ids.includes(id)) {
      return failure('SKELETON_AC_INVALID', `Invalid or duplicate AC id: ${raw}`);
    }
    ids.push(id);
  }
  return validated({
    schemaVersion: '1',
    target: targetFor(repository, subjectRevision, ids),
    verification: ids.map((acId) => ({ acId, status: 'NOT_RUN' })),
    gaps: {
      items: boundedGaps([
        'Skeleton: no QA result is recorded yet. Fill each AC with its status, basis, attempts ' +
          'or notRunReason, its expected value and source, and execution.runner and environment.os.',
      ]),
    },
  });
}

/**
 * Convert a JUnit XML report into QA evidence. The AC to test association comes only from
 * `mapping`; tests that no entry names are not used.
 *
 * @param {object} input
 * @param {string | Buffer} input.junit - the report bytes; the artifact sha256 is taken from them
 * @param {Record<string, Array<string | { glob: string }> | { tests: Array<string |
 *   { glob: string }>, expected?: { value: string, source?: string, sourcePath?: string },
 *   basis?: string }>} input.mapping - AC id to test names (exact `name` or
 *   `suite > ... > name`) or `{ glob }` patterns where `*` matches anything. The object form adds
 *   the caller's claims, written as given
 * @param {(path: string) => Buffer} [input.readSource] - reads an `expected.sourcePath`, relative to
 *   the repository; only its sha256 is written
 * @param {string} input.repository
 * @param {string} input.subjectRevision
 * @param {{ root: 'repository' | 'artifacts', path: string }} input.artifact - where the audit
 *   reads the report from (§3.5)
 * @param {string} [input.runner] - caller-reported test runner
 * @param {string} [input.os] - caller-reported test OS, never inferred from the converter
 * @param {boolean} [input.showMatchExamples] - include up to three report names on a complete AC miss
 * @param {string} [input.startedAt] - the run's start time, RFC 3339 with an offset, used only
 *   for testcases whose testsuite has no usable `timestamp` (node:test writes none). Never
 *   defaulted: without it such testcases give no attempt.
 * @param {string} [input.command] - the command that ran the tests, written to every attempt
 * @param {number} [input.exitCode] - the exit code of that whole run, written to every attempt
 *   as is. It is one value for the run, not per AC, so a run with a failing test gives a
 *   non-zero code that the audit reports as a mismatch on the passing ACs (§3.4). Neither is
 *   defaulted: without them `command` is left out and `exitCode` is null.
 */
function convertJunitToQaEvidence({
  junit,
  mapping,
  repository,
  subjectRevision,
  artifact,
  readSource,
  runner,
  os,
  showMatchExamples = false,
  startedAt,
  command,
  exitCode,
}) {
  for (const [key, value] of Object.entries({ runner, os })) {
    if (value !== undefined && !isValidEnvironmentLabel(value)) {
      return failure(
        'JUNIT_ENVIRONMENT_INVALID',
        key +
          ' must be a non-blank string of at most ' +
          JUNIT_LIMITS.environmentLabelLength +
          ' characters'
      );
    }
  }
  if (startedAt !== undefined && !isRfc3339WithOffset(startedAt)) {
    return failure(
      'JUNIT_STARTED_AT_INVALID',
      'startedAt must be an RFC 3339 date-time with a time-zone offset, such as 2026-12-01T10:00:00Z'
    );
  }
  if (command !== undefined && !isValidCommand(command)) {
    return failure(
      'JUNIT_COMMAND_INVALID',
      `command must be a non-blank string of at most ${JUNIT_LIMITS.commandLength} characters`
    );
  }
  if (exitCode !== undefined && !isValidExitCode(exitCode)) {
    return failure(
      'JUNIT_EXIT_CODE_INVALID',
      `exitCode must be an integer from ${JUNIT_LIMITS.exitCodeMin} to ${JUNIT_LIMITS.exitCodeMax}`
    );
  }
  const parsed = parseJunitXml(junit);
  if (!parsed.ok) return parsed;
  const normalized = normalizeMapping(mapping);
  if (!normalized.ok) return normalized;
  if (
    !qa_evidence_junit_isObject(artifact) ||
    (artifact.root !== 'repository' && artifact.root !== 'artifacts') ||
    isArtifactPathRejected(artifact.path)
  ) {
    return failure(
      'JUNIT_ARTIFACT_PATH_INVALID',
      'The artifact needs root "repository" or "artifacts" and a relative path the audit can read'
    );
  }

  const entryCount = normalized.criteria.reduce((sum, { entries }) => sum + entries.length, 0);
  if (entryCount * parsed.testcases.length > JUNIT_LIMITS.matchPairs) {
    return failure(
      'JUNIT_TOO_LARGE',
      `Mapping entries times testcases exceeds ${JUNIT_LIMITS.matchPairs}; narrow the mapping`
    );
  }

  const sources = readSourceRefs(normalized.criteria, readSource);
  if (!sources.ok) return sources;
  const { sourceRefs } = sources;

  const gaps = [];
  const matchedLines = [];
  const used = new Set();
  let hasUnmatchedAc = false;
  let attemptsLeftOut = 0;
  let attemptsWritten = 0;
  const verification = normalized.criteria.map(({ acId, entries, basis }) => {
    const matched = new Set();
    const missing = [];
    for (const entry of entries) {
      const hits = parsed.testcases.filter((testcase) => entryMatches(entry, testcase));
      if (hits.length === 0) missing.push(describeEntry(entry));
      for (const hit of hits) {
        matched.add(hit);
        used.add(hit);
      }
    }
    if (missing.length > 0 && matched.size === 0) hasUnmatchedAc = true;
    const statuses = [...matched].map((testcase) =>
      testcase.outcome === 'pass' ? 'PASS' : testcase.outcome === 'skipped' ? 'SKIP' : 'FAIL'
    );
    if (missing.length > 0 || matched.size === 0) statuses.push('NOT_RUN');
    const status = statuses.reduce((worst, next) =>
      STATUS_SEVERITY[next] < STATUS_SEVERITY[worst] ? next : worst
    );

    const notPassing = [...matched].filter((testcase) => testcase.outcome !== 'pass');
    if (missing.length > 0 || notPassing.length > 0 || entries.length === 0) {
      const parts = [`${acId}: ${status}`];
      if (entries.length === 0) parts.push('no test is mapped');
      if (missing.length > 0) parts.push(`not in the JUnit report: ${missing.join('; ')}`);
      for (const outcome of ['failure', 'error', 'skipped']) {
        const names = notPassing
          .filter((t) => t.outcome === outcome)
          .map((t) => (t.suiteFailed ? `${t.fullName} (suite-level ${outcome})` : t.fullName));
        if (names.length > 0) parts.push(`${outcome}: ${names.join('; ')}`);
      }
      gaps.push(parts.join('. '));
    }
    if (matched.size > 0) {
      const names = [...matched].map((testcase) => testcase.fullName).join('; ');
      matchedLines.push(`${acId} matched ${matched.size} testcases: ${names}`);
    }

    const result = { acId, status };
    if (status === 'PASS' || status === 'FAIL') {
      if (basis !== undefined) result.basis = basis;
      const times = [...matched]
        .map((testcase) => testcase.startedAt ?? startedAt ?? null)
        .filter((time) => time !== null)
        .sort((a, b) => Date.parse(a) - Date.parse(b));
      if (times.length < matched.size) {
        attemptsLeftOut += 1;
        gaps.push(
          `${acId}: attempts are left out because ${matched.size - times.length} of ` +
            `${matched.size} matched testcases have no valid testsuite timestamp with a time-zone ` +
            'offset. Give the run start time with --started-at to record them.'
        );
      } else {
        attemptsWritten += 1;
        result.attempts = [
          {
            startedAt: times[0],
            status,
            logRef: JUNIT_ARTIFACT_ID,
            assertions: null,
            ...(command === undefined ? {} : { command }),
            exitCode: exitCode ?? null,
            exitCodeSource: exitCode === undefined ? EXIT_CODE_SOURCE : GIVEN_EXIT_CODE_SOURCE,
          },
        ];
      }
    }
    return result;
  });

  const unused = parsed.testcases.length - used.size;
  // command and exitCode live only in attempts, so they are dropped when a PASS / FAIL AC has no
  // attempts or when no AC has any.
  const dropping = attemptsLeftOut > 0 || attemptsWritten === 0;
  const dropped = [
    ...(command !== undefined && dropping ? ['command'] : []),
    ...(exitCode !== undefined && dropping ? ['exit code'] : []),
  ];
  const droppedFor =
    attemptsLeftOut > 0
      ? `the ${attemptsLeftOut} ${attemptsLeftOut === 1 ? 'AC' : 'ACs'} whose attempts are left out` +
        (attemptsWritten > 0 ? ' (recorded in the attempts of the other ACs)' : '')
      : 'any AC, because no AC has an attempt';
  // Per-AC gaps may be clipped. Keep the recovery step in the first item.
  const missingTime =
    attemptsLeftOut > 0
      ? ` Missing startedAt for ${attemptsLeftOut} ${attemptsLeftOut === 1 ? 'AC' : 'ACs'}. Supply --started-at.`
      : '';
  const total = normalized.criteria.length;
  const expectedWritten = normalized.criteria.filter(({ expected }) => expected).length;
  const withoutSource = normalized.criteria.filter(
    ({ expected }) => expected && expected.source === undefined
  ).length;
  // A given basis is not written for a SKIP / NOT_RUN AC, so count the results.
  const basisWritten = verification.filter(({ basis }) => basis).length;
  // The name of a field that some ACs lack, with their number unless it is all of them.
  const lacking = (name, written) => {
    if (written === total) return [];
    return [written === 0 ? name : `${name} for ${total - written} of ${total} ACs`];
  };
  const claimed = [
    ...(expectedWritten > 0 ? ['expected values'] : []),
    ...(basisWritten > 0 ? ['basis'] : []),
  ];
  const unfilled = [
    ...lacking('Expected values', expectedWritten),
    ...(withoutSource > 0 ? [`expected.source for ${withoutSource} of ${total} ACs`] : []),
    ...lacking('basis', basisWritten),
    'assertions',
    ...(command === undefined || dropped.includes('command') ? ['command'] : []),
    ...(exitCode === undefined || dropped.includes('exit code') ? ['exit code'] : []),
    ...(runner === undefined ? ['execution.runner'] : []),
    ...(os === undefined ? ['environment.os'] : []),
  ];
  gaps.unshift(
    `Converted from JUnit XML. ${unfilled.length > 1 ? `${unfilled.slice(0, -1).join(', ')} and ` : ''}` +
      `${unfilled.at(-1)} are not in JUnit and are left unfilled.` +
      (claimed.length > 0 ? ` Self-reported by the caller: ${claimed.join(' and ')}.` : '') +
      missingTime +
      (dropped.length === 0
        ? ''
        : ` The given ${dropped.join(' and ')} ${dropped.length === 1 ? 'is' : 'are'} not ` +
          `recorded for ${droppedFor}.`)
  );
  if (showMatchExamples === true && hasUnmatchedAc && parsed.testcases.length > 0) {
    // Unmapped names may be sensitive. Include them once, only by request.
    const examples = parsed.testcases
      .slice(0, 3)
      .map(({ fullName }) =>
        fullName.length > 96
          ? fullName.slice(0, 93).replace(/[\uD800-\uDBFF]$/, '') + '...'
          : fullName
      );
    gaps.splice(
      1,
      0,
      'JUnit examples (first names, possibly truncated): ' + JSON.stringify(examples)
    );
  }
  if (unused > 0) gaps.push(`${unused} testcases in the JUnit report are not mapped to any AC`);
  // Problems come first so that clipping to the gap limit drops the matched lists before them.
  gaps.push(...matchedLines);

  const target = targetWithExpected(repository, subjectRevision, normalized.criteria, sourceRefs);

  const result = validated({
    schemaVersion: '1',
    target,
    verification,
    artifacts: {
      refs: [
        {
          id: JUNIT_ARTIFACT_ID,
          root: artifact.root,
          path: artifact.path,
          sha256: sha256Hex(typeof junit === 'string' ? Buffer.from(junit, 'utf8') : junit),
        },
        ...sourceRefs.values(),
      ],
    },
    ...(runner === undefined ? {} : { execution: { runner } }),
    ...(os === undefined ? {} : { environment: { os } }),
    gaps: { items: boundedGaps(gaps) },
  });
  if (result.ok && entryCount > 0 && used.size === 0) result.noMappingHits = true;
  return result;
}

;// CONCATENATED MODULE: external "node:url"
const external_node_url_namespaceObject = __WEBPACK_EXTERNAL_createRequire(import.meta.url)("node:url");
;// CONCATENATED MODULE: ./scripts/lib/is-direct-run.mjs
// Canonical "is this module the CLI entry point?" check (regression F-1).
//
// Background: this repo previously had THREE different inline
// implementations of this check spread across scripts/*.mjs:
//   1. The "canonical" form with no error handling:
//        process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
//   2. A try/catch-guarded copy of (1) (scripts/evaluate-convergence-efficiency.mjs).
//   3. A looser `process.argv[1].endsWith('<script-name>')` form
//        (scripts/skill-changelog.mjs).
// Form (1) crashes at *import time* with ENOENT whenever `process.argv[1]`
// does not resolve to a real file on disk. This is not hypothetical: running
// `node --input-type=module -` and piping `import '<script>.mjs'` via stdin
// (used to regression-test these scripts, and independently reproduced by
// Codex) leaves `process.argv[1]` unset or pointing at a synthetic path, so
// `realpathSync()` throws before the importing code ever runs. Form (3)
// avoids the crash but is a weaker, drift-prone stand-in for the intended
// check.
//
// This helper is the single source of truth: it keeps the strict
// `import.meta.url === pathToFileURL(realpathSync(...)).href` comparison
// (which correctly handles symlinks) but never lets a missing/synthetic
// `process.argv[1]` crash the importing module — any failure to resolve
// falls back to `false` (i.e. "not a direct run"), which is always the safe
// default: at worst it skips a CLI entry point, it never runs one it
// shouldn't.





/**
 * Detect whether the current module was invoked directly as a CLI entry
 * point (e.g. `node scripts/foo.mjs`) rather than merely `import`-ed by
 * another module (tests, other scripts, bundlers, `node --input-type=module -`).
 *
 * @param {string} importMetaUrl - the caller's `import.meta.url`.
 * @returns {boolean} true if this module is the process's entry point.
 */
function isDirectRun(importMetaUrl) {
  const entryArg = external_node_process_namespaceObject.argv[1];
  if (!entryArg) return false;
  try {
    return importMetaUrl === (0,external_node_url_namespaceObject.pathToFileURL)((0,external_node_fs_namespaceObject.realpathSync)(entryArg)).href;
  } catch {
    return false;
  }
}

;// CONCATENATED MODULE: ./scripts/qa-evidence-from-junit.mjs
// Write QA evidence (schemas/qa-evidence.schema.json) as an unfilled skeleton or from JUnit XML.
// The conversion rules live in src/lib/qa-evidence-junit.mjs.
//
//   node scripts/qa-evidence-from-junit.mjs --skeleton --repository owner/name \
//     --revision <40-hex> (--ac AC-1 --ac AC-2 | --map map.json) [--output qa-evidence.json]
//   node scripts/qa-evidence-from-junit.mjs --map map.json --repository owner/name \
//     --revision <40-hex> [--junit junit.xml] [--artifact-root repository|artifacts]
//     [--artifact-path <path>] [--started-at <RFC 3339 with offset>] [--command <string>]
//     [--exit-code <integer>] [--runner <name>] [--os <name>] [--output qa-evidence.json]
//
// --skeleton with --map reads no JUnit report: every AC in the map is NOT_RUN, with its mapped
// tests in gaps.
// --started-at is the run's start time for testcases whose testsuite has no timestamp (the
// node:test reporter writes none). It is never defaulted; without it those give no attempts.
// --command and --exit-code are the command that ran the tests and the exit code of that whole
// run, written to every attempt. Neither is defaulted.
// An AC in the map is an array of tests, or { "tests": [...], "expected": { "value", "source",
// "sourcePath" }, "basis" } to record the caller's claims about it as well.
//
// Exit codes: 0 written, 1 the input could not be converted, 2 usage error.








const OPTIONS = {
  skeleton: { type: 'boolean', default: false },
  repository: { type: 'string' },
  revision: { type: 'string' },
  ac: { type: 'string', multiple: true, default: [] },
  // `multiple` only so that a repeat is seen and refused: parseArgs otherwise keeps the last one.
  junit: { type: 'string', multiple: true },
  map: { type: 'string' },
  'artifact-root': { type: 'string' },
  'artifact-path': { type: 'string' },
  runner: { type: 'string' },
  os: { type: 'string' },
  'show-match-examples': { type: 'boolean' },
  'started-at': { type: 'string' },
  command: { type: 'string' },
  'exit-code': { type: 'string' },
  output: { type: 'string' },
  help: { type: 'boolean', default: false },
};

const USAGE = [
  'Usage:',
  '  qa-evidence-from-junit --skeleton --repository <owner/name> --revision <sha>',
  '    (--ac <id>... | --map <map.json>)  with --map, list its ACs and tests as not run',
  '  qa-evidence-from-junit --map <map.json> --repository <owner/name> --revision <sha>',
  '    [--junit <file>] [--artifact-root repository|artifacts] [--artifact-path <path>]',
  '    [--runner <name>] [--os <name>]  actual test environment, never inferred from this host',
  '    [--show-match-examples]  include up to three potentially sensitive report names in gaps on a complete AC miss',
  '    [--started-at <RFC 3339 with offset>]  fallback only when no usable zoned suite timestamp exists',
  '    [--command <string>] [--exit-code <integer>]  command and exit code of the whole run',
  'Common: [--output <new file>] (default: stdout)',
].join('\n');

// O_NONBLOCK keeps a FIFO from blocking the open; the type and size come from the same
// descriptor that is then read.
function readBounded(file, limit) {
  const fd = (0,external_node_fs_namespaceObject.openSync)(file, external_node_fs_namespaceObject.constants.O_RDONLY | external_node_fs_namespaceObject.constants.O_NONBLOCK);
  try {
    const stat = (0,external_node_fs_namespaceObject.fstatSync)(fd);
    if (!stat.isFile()) throw new Error(`${file} is not a regular file`);
    if (stat.size > limit) throw new Error(`${file} is larger than ${limit} bytes`);
    const content = (0,external_node_fs_namespaceObject.readFileSync)(fd);
    if (content.length > limit) throw new Error(`${file} is larger than ${limit} bytes`);
    return content;
  } finally {
    (0,external_node_fs_namespaceObject.closeSync)(fd);
  }
}

const CONFLICTS = [
  ['map', 'ac'],
  ['skeleton', 'junit'],
  ['skeleton', 'artifact-root'],
  ['skeleton', 'artifact-path'],
  ['skeleton', 'runner'],
  ['skeleton', 'os'],
  ['skeleton', 'show-match-examples'],
  ['skeleton', 'started-at'],
  ['skeleton', 'command'],
  ['skeleton', 'exit-code'],
];

/**
 * @param {string[]} argv
 * @param {{ stdout?: (text: string) => void, stderr?: (text: string) => void }} [io]
 * @returns {number} exit code
 */
function main(argv, io = {}) {
  const stdout = io.stdout ?? ((text) => external_node_process_namespaceObject.stdout.write(text));
  const stderr = io.stderr ?? ((text) => external_node_process_namespaceObject.stderr.write(text));
  let values;
  try {
    ({ values } = (0,external_node_util_namespaceObject.parseArgs)({ args: argv, options: OPTIONS, strict: true }));
  } catch (error) {
    stderr(`${error.message}\n${USAGE}\n`);
    return 2;
  }
  if (values.help) {
    stdout(`${USAGE}\n`);
    return 0;
  }
  if (!values.repository || !values.revision) {
    stderr(`--repository and --revision are required\n${USAGE}\n`);
    return 2;
  }
  if (values.map === '' || (!values.skeleton && values.map === undefined)) {
    stderr(`Give --skeleton or --map <file>\n${USAGE}\n`);
    return 2;
  }
  const given = (name) =>
    Array.isArray(values[name]) ? values[name].length > 0 : values[name] !== undefined;
  for (const [mode, option] of CONFLICTS) {
    if (values[mode] && given(option)) {
      stderr(`--${option} cannot be used with --${mode}\n${USAGE}\n`);
      return 2;
    }
  }
  if (values.junit?.length > 1) {
    stderr(`--junit can be given only once; merge the reports into one file\n${USAGE}\n`);
    return 2;
  }
  for (const key of ['runner', 'os']) {
    if (values[key] !== undefined && !isValidEnvironmentLabel(values[key])) {
      stderr(
        `--${key} must be a non-blank string of at most ${JUNIT_LIMITS.environmentLabelLength} characters\n${USAGE}\n`
      );
      return 2;
    }
  }
  const startedAt = values['started-at'];
  if (startedAt !== undefined && !isRfc3339WithOffset(startedAt)) {
    stderr(`--started-at must be RFC 3339 with a time-zone offset, got: ${startedAt}\n${USAGE}\n`);
    return 2;
  }
  const command = values.command;
  if (command !== undefined && !isValidCommand(command)) {
    stderr(
      `--command must be a non-blank string of at most ${JUNIT_LIMITS.commandLength} characters\n${USAGE}\n`
    );
    return 2;
  }
  const exitCodeText = values['exit-code'];
  // Only a plain decimal integer: Number() would also read "1.0", " 1", "0x1" and "".
  const exitCode = exitCodeText === undefined ? undefined : Number(exitCodeText);
  if (exitCodeText !== undefined && (!/^-?\d+$/.test(exitCodeText) || !isValidExitCode(exitCode))) {
    stderr(
      `--exit-code must be a decimal integer from ${JUNIT_LIMITS.exitCodeMin} to ` +
        `${JUNIT_LIMITS.exitCodeMax}, got: ${exitCodeText}\n${USAGE}\n`
    );
    return 2;
  }

  const junitPath = values.junit?.[0] ?? CWD_DEFAULTS.junit;
  let junit;
  let mapping;
  try {
    if (!values.skeleton) junit = readBounded(junitPath, JUNIT_LIMITS.bytes);
    if (values.map !== undefined) {
      mapping = JSON.parse(readBounded(values.map, JUNIT_LIMITS.mappingBytes).toString('utf8'));
    }
  } catch (error) {
    stderr(`Cannot read the input: ${error.message}\n`);
    return 1;
  }
  const readSource = (file) => readBounded(file, JUNIT_LIMITS.bytes);

  let result;
  if (values.skeleton) {
    result = buildQaEvidenceSkeleton({
      repository: values.repository,
      subjectRevision: values.revision,
      acIds: values.ac,
      mapping,
      readSource,
    });
  } else {
    result = convertJunitToQaEvidence({
      junit,
      mapping,
      repository: values.repository,
      subjectRevision: values.revision,
      artifact: {
        root: values['artifact-root'] ?? 'repository',
        path: values['artifact-path'] ?? junitPath,
      },
      readSource,
      runner: values.runner,
      os: values.os,
      showMatchExamples: values['show-match-examples'],
      startedAt,
      command,
      exitCode,
    });
  }

  if (!result.ok) {
    for (const { code, message } of result.errors) stderr(`${code}: ${message}\n`);
    return 1;
  }
  if (result.noMappingHits) {
    stderr(
      'Warning: No mapped entry matched a JUnit testcase. Check name or suite > name (not classname). Use --show-match-examples to include report names in gaps.\n'
    );
  }
  const text = `${JSON.stringify(result.evidence, null, 2)}\n`;
  if (!values.output) {
    stdout(text);
    return 0;
  }
  try {
    (0,external_node_fs_namespaceObject.writeFileSync)(values.output, text, { flag: 'wx' });
  } catch (error) {
    stderr(`Cannot write ${values.output}: ${error.message}\n`);
    return 1;
  }
  return 0;
}

if (isDirectRun(import.meta.url)) external_node_process_namespaceObject.exitCode = main(external_node_process_namespaceObject.argv.slice(2));

var __webpack_exports__main = __webpack_exports__.i;
export { __webpack_exports__main as main };
