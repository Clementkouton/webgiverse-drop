module.exports = [
"[project]/src/lib/chariow.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "validateChariowLicense",
    ()=>validateChariowLicense,
    "verifyChariowWebhookSignature",
    ()=>verifyChariowWebhookSignature
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$server$2d$only$2f$empty$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/server-only/empty.js [app-route] (ecmascript)");
;
async function validateChariowLicense(licenseKey) {
    if (!process.env.CHARIOW_API_KEY) {
        // Mode démo local : la clé n'est validée que par son format (WD-PRO-…/WD-AGENCY-…).
        return {
            valid: true
        };
    }
    try {
        const res = await fetch("https://api.chariow.com/v1/licenses/validate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${process.env.CHARIOW_API_KEY}`
            },
            body: JSON.stringify({
                key: licenseKey,
                product: "webgiverse-drop"
            }),
            signal: AbortSignal.timeout(15_000)
        });
        if (!res.ok) {
            return {
                valid: false,
                message: "Clé de licence introuvable ou expirée sur Chariow."
            };
        }
        const data = await res.json();
        const plan = String(data.plan ?? "").toUpperCase() === "AGENCY" ? "AGENCY" : "PRO";
        if (data.status && data.status.toLowerCase() !== "active") {
            return {
                valid: false,
                message: "Cette licence n'est pas active (statut Chariow : " + data.status + ")."
            };
        }
        return {
            valid: true,
            plan
        };
    } catch  {
        return {
            valid: false,
            message: "Impossible de joindre l'API Chariow pour valider la clé. Réessayez plus tard."
        };
    }
}
async function verifyChariowWebhookSignature(rawBody, signatureHeader) {
    const secret = process.env.CHARIOW_WEBHOOK_SECRET;
    if (!secret) return false;
    if (!signatureHeader) return false;
    const { createHmac, timingSafeEqual } = await __turbopack_context__.A("[externals]/crypto [external] (crypto, cjs, async loader)");
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const provided = signatureHeader.replace(/^sha256=/, "");
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(provided, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
}
}),
];

//# sourceMappingURL=src_lib_chariow_ts_e9ba7dcb._.js.map