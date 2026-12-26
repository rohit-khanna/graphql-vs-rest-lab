import { Box, Typography } from "@mui/material";
import type { RunResult } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { groupSql } from "./SqlLog.tsx";

type Props = {
  modes: Mode[];
  results: Record<string, RunResult>;
  selected: Mode;
};

// Bars for the selected mode's SQL statements, then the total of every other mode
// that has run. All bars share one scale, so 351 against 4 looks as big as it is.
export function SqlChart({ modes, results, selected }: Props) {
  const result = results[selected.id];
  const others = modes.filter((mode) => mode.id !== selected.id && results[mode.id]);
  const max = Math.max(1, ...modes.map((mode) => results[mode.id]?.sql.length ?? 0));

  if (!result) {
    return (
      <Typography variant="body2" color="text.secondary">
        Run this mode to see its SQL queries as bars.
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
        {selected.label}: {result.sql.length} SQL queries
      </Typography>
      {groupSql(result.sql).map((group) => (
        <Bar key={group.sql} label={group.sql} value={group.count} max={max} color="warning.main" />
      ))}
      {others.length > 0 && (
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mt: 1 }}>
          Compare with
        </Typography>
      )}
      {others.map((mode) => (
        <Bar key={mode.id} label={mode.label} value={results[mode.id].sql.length} max={max} color="primary.main" />
      ))}
    </Box>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 14rem) 3rem 1fr", gap: 1.5, alignItems: "center" }}>
      <Box
        title={label}
        sx={{
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: 12,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </Box>
      <Box sx={{ textAlign: "right", fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{value}</Box>
      <Box sx={{ height: 12, bgcolor: "grey.100", borderRadius: 0.5, overflow: "hidden" }}>
        <Box sx={{ height: "100%", width: `${(value / max) * 100}%`, minWidth: 3, bgcolor: color }} />
      </Box>
    </Box>
  );
}
