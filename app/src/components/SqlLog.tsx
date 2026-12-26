import { Box, Typography } from "@mui/material";
import type { RunResult, SqlEntry } from "../api.ts";
import { formatMs } from "../format.ts";

type SqlGroup = {
  sql: string;
  count: number;
  totalMs: number;
};

// Shortens plain column lists, "SELECT id, name FROM x" becomes "SELECT ... FROM x",
// so the log shows what each query does. Expressions such as to_jsonb(...)
// contain brackets, so they do not match and stay visible.
function displaySql(sql: string): string {
  const oneLine = sql.replace(/\s+/g, " ").trim();
  return oneLine.replace(/SELECT [\w\s,]+ FROM /g, "SELECT ... FROM ");
}

// Identical statements are grouped, so 250 lookups show as one line with x250.
export function groupSql(entries: SqlEntry[]): SqlGroup[] {
  const groups = new Map<string, SqlGroup>();
  for (const entry of entries) {
    const sql = displaySql(entry.sql);
    const group = groups.get(sql) ?? { sql, count: 0, totalMs: 0 };
    group.count++;
    group.totalMs += entry.durationMs;
    groups.set(sql, group);
  }
  return [...groups.values()];
}

// The SQL one run sent, grouped by statement.
export function SqlLog({ result }: { result?: RunResult }) {
  if (!result) {
    return (
      <Typography variant="body2" color="text.secondary">
        Run this mode to see the SQL it sends.
      </Typography>
    );
  }

  if (result.sql.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No SQL queries. The server did not touch the database.
      </Typography>
    );
  }

  return (
    <>
      <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, maxHeight: 360, overflow: "auto" }}>
        {groupSql(result.sql).map((group) => (
          <Box
            component="li"
            key={group.sql}
            sx={{
              display: "grid",
              gridTemplateColumns: "4.5rem 1fr auto",
              gap: 1.5,
              py: 1,
              borderBottom: 1,
              borderColor: "divider",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 13,
            }}
          >
            <Box sx={{ fontWeight: 600, textAlign: "right" }}>x{group.count}</Box>
            <Box sx={{ wordBreak: "break-word" }}>{group.sql}</Box>
            <Box sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>{formatMs(group.totalMs)}</Box>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
        Time is the total for each line. Queries run in parallel on 10 connections, so it can add up to more than the run's total time.
      </Typography>
    </>
  );
}
