export function downloadCsv(filename: string, rows: object[]) {
  if (!rows.length) return;

  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const header = (key: string) =>
    key
      .split("_")
      .map((part) =>
        part.toLowerCase() === "id" ? "ID" : part.charAt(0).toUpperCase() + part.slice(1),
      )
      .join(" ");
  const cell = (value: unknown) => {
    let text =
      value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    if (typeof value === "string" && /^[\s]*[=+\-@]/.test(value)) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [
    keys.map((key) => cell(header(key))).join(","),
    ...rows.map((row) => {
      const values = row as Record<string, unknown>;
      return keys.map((key) => cell(values[key])).join(",");
    }),
  ].join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
