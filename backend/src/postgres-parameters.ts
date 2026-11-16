// Existing prepared statements use question-mark placeholders. Native queries
// use PostgreSQL positional parameters directly.
export function postgresParameters(sql: string) {
  let result = "",
    position = 0,
    count = 0,
    native = false;
  while (position < sql.length) {
    const start = position,
      character = sql[position];
    if (character === "'" || character === '"') {
      const escaped =
        character === "'" && /(?:^|\W)[eE]$/.test(sql.slice(0, position));
      position++;
      let closed = false;
      while (position < sql.length) {
        if (escaped && sql[position] === "\\") {
          position += 2;
          continue;
        }
        if (sql[position++] !== character) continue;
        if (sql[position] === character) {
          position++;
          continue;
        }
        closed = true;
        break;
      }
      if (!closed) throw new Error("PG_UNTERMINATED_QUOTE");
    } else if (sql.startsWith("--", position)) {
      const end = sql.indexOf("\n", position);
      position = end < 0 ? sql.length : end + 1;
    } else if (sql.startsWith("/*", position)) {
      let depth = 1;
      position += 2;
      while (position < sql.length && depth) {
        if (sql.startsWith("/*", position)) {
          depth++;
          position += 2;
        } else if (sql.startsWith("*/", position)) {
          depth--;
          position += 2;
        } else position++;
      }
      if (depth) throw new Error("PG_UNTERMINATED_COMMENT");
    } else if (
      character === "$" &&
      /^\$(?:[a-zA-Z_]\w*)?\$/.test(sql.slice(position))
    ) {
      const tag = sql.slice(position).match(/^\$(?:[a-zA-Z_]\w*)?\$/)![0];
      const end = sql.indexOf(tag, position + tag.length);
      if (end < 0) throw new Error("PG_UNTERMINATED_DOLLAR_QUOTE");
      position = end + tag.length;
    } else if (character === "?") {
      result += `$${++count}`;
      position++;
      continue;
    } else {
      if (character === "$" && /\d/.test(sql[position + 1] || ""))
        native = true;
      position++;
    }
    result += sql.slice(start, position);
  }
  if (count && native) throw new Error("PG_MIXED_PARAMETERS");
  return result;
}
