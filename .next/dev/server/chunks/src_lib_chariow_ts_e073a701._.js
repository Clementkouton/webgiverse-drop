module.exports = [
"[project]/src/lib/chariow.ts [app-route] (ecmascript, async loader)", ((__turbopack_context__) => {

__turbopack_context__.v((parentImport) => {
    return Promise.all([
  "server/chunks/[externals]_crypto_190d963f._.js",
  "server/chunks/src_lib_chariow_ts_e9ba7dcb._.js"
].map((chunk) => __turbopack_context__.l(chunk))).then(() => {
        return parentImport("[project]/src/lib/chariow.ts [app-route] (ecmascript)");
    });
});
}),
];