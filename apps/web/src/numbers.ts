/** A lone separator is decimal. Mixed separators use the last as decimal. */
export function parseNumber(text: string | undefined): number | undefined {
  if (!text?.trim()) return undefined;
  const value = text.trim().replace(/[\s\u00a0]/g, "");
  if (!/^[+-]?[\d.,]+$/.test(value)) return NaN;
  const comma = value.lastIndexOf(","), dot = value.lastIndexOf(".");
  let normalized = value;
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    const thousands = decimal === "," ? "." : ",";
    const parts = value.split(decimal);
    if (parts.length !== 2 || !new RegExp("^[+-]?\\d{1,3}(\\" + thousands + "\\d{3})+$").test(parts[0]!)) return NaN;
    normalized = parts[0]!.split(thousands).join("") + "." + parts[1];
  } else normalized = value.replace(",", ".");
  return Number(normalized);
}
