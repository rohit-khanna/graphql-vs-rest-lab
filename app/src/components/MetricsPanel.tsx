import { Box, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import type { RunResult } from "../api.ts";
import type { Mode } from "../useRuns.ts";
import { formatBytes, formatMs } from "../format.ts";

type Props = {
  modes: Mode[];
  results: Record<string, RunResult>;
  runningId: string | null;
  onRun: (mode: Mode) => void;
};

const numberCell = { fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", verticalAlign: "top" } as const;
const headerCell = { whiteSpace: "nowrap", color: "text.secondary" } as const;

// One row per mode, so the modes can be compared side by side.
export function MetricsPanel({ modes, results, runningId, onRun }: Props) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={headerCell}>Mode</TableCell>
            <TableCell sx={headerCell} align="right">Requests</TableCell>
            <TableCell sx={headerCell} align="right">SQL queries</TableCell>
            <TableCell sx={headerCell} align="right">Response</TableCell>
            <TableCell sx={headerCell} align="right">Transferred</TableCell>
            <TableCell sx={headerCell} align="right">Time</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {modes.map((mode) => {
            const result = results[mode.id];
            return (
              <TableRow key={mode.id}>
                <TableCell component="th" scope="row" sx={{ whiteSpace: "nowrap", verticalAlign: "top" }}>
                  {mode.label}
                </TableCell>
                <TableCell align="right" sx={numberCell}>
                  <CountWithExpected value={result?.httpRequests} expected={mode.expected?.httpRequests} />
                </TableCell>
                <TableCell align="right" sx={{ ...numberCell, fontWeight: 600 }}>
                  <CountWithExpected value={result?.sql.length} expected={mode.expected?.sqlQueries} />
                </TableCell>
                <TableCell align="right" sx={numberCell}>{result ? formatBytes(result.responseBytes) : "-"}</TableCell>
                <TableCell align="right" sx={numberCell}>{result ? formatBytes(result.transferBytes) : "-"}</TableCell>
                <TableCell align="right" sx={numberCell}>{result ? formatMs(result.totalMs) : "-"}</TableCell>
                <TableCell align="right" sx={{ verticalAlign: "top" }}>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={runningId !== null}
                    loading={runningId === mode.id}
                    onClick={() => onRun(mode)}
                  >
                    Run
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// Shows a measured count with the count SPEC.md expects under it.
// The words carry the meaning, so the result is clear without relying on color.
function CountWithExpected({ value, expected }: { value?: number; expected?: number }) {
  if (expected === undefined) return <>{value ?? "-"}</>;

  let note = `expected ${expected}`;
  let color = "text.secondary";
  if (value !== undefined) {
    const matches = value === expected;
    note = matches ? "as expected" : `expected ${expected}`;
    color = matches ? "success.main" : "error.main";
  }

  return (
    <>
      {value ?? "-"}
      <Box component="span" sx={{ display: "block", fontSize: 12, fontWeight: 400, color }}>
        {note}
      </Box>
    </>
  );
}
