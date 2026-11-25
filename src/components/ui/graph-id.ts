/** Private transport IDs keep opaque caller IDs out of engine keys and CSS selectors. */
export function graphEngineId(id: string): string {
  let encoded = "g_";
  for (let i = 0; i < id.length; i++) encoded += id.charCodeAt(i).toString(16).padStart(4, "0");
  return encoded;
}
export function graphPublicId(id: string): string | undefined {
  if (!/^g_(?:[0-9a-f]{4})+$/.test(id)) return undefined;
  let decoded = "";
  for (let i = 2; i < id.length; i += 4) decoded += String.fromCharCode(parseInt(id.slice(i, i + 4), 16));
  return decoded;
}
