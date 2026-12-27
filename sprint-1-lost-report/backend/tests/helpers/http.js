// Small fetch helpers for the tests (Node 18+ has fetch, FormData and Blob built in)
const PNG = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64"
);

const png = () => ({ blob: new Blob([PNG], { type: "image/png" }), name: "photo.png" });
const textFile = () => ({ blob: new Blob(["hello"], { type: "text/plain" }), name: "notes.txt" });

// multipart/form-data POST with optional image
async function postForm(base, route, fields, file) {
    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value));
    if (file) form.append("image", file.blob, file.name);
    const res = await fetch(base + route, { method: "POST", body: form });
    return { status: res.status, body: await res.json() };
}

async function getJson(base, route) {
    const res = await fetch(base + route);
    return { status: res.status, body: await res.json() };
}

module.exports = { png, textFile, postForm, getJson };
