import { useState, type ReactNode } from "react";
import { Alert, Box, Button, Chip, Paper, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import type { RunResult, Settings } from "../api.ts";
import { useRuns, type Mode } from "../useRuns.ts";
import { formatBytes, formatMs } from "../format.ts";
import { MetricsPanel } from "./MetricsPanel.tsx";
import { RequestView } from "./RequestView.tsx";
import { SqlChart } from "./SqlChart.tsx";
import { SqlLog } from "./SqlLog.tsx";

// What App passes to every screen.
export type ScreenProps = {
  settings: Settings;
  // The latency controls, shown at the top of the inspector.
  environment: ReactNode;
};

type Props = ScreenProps & {
  title: string;
  intro: ReactNode;
  // What the user should expect to see, stated before the run.
  hypothesis: ReactNode;
  // What the numbers show, and why. Shown as the conclusion.
  explanation: ReactNode;
  // An honest caveat about the result.
  note?: ReactNode;
  modes: Mode[];
};

type HypothesisStatus = "pending" | "confirmed" | "mismatch";

// Confirmed once every mode with expected counts has run and matches them.
function hypothesisStatus(modes: Mode[], results: Record<string, RunResult>): HypothesisStatus {
  let status: HypothesisStatus = "confirmed";
  for (const mode of modes) {
    const expected = mode.expected;
    if (!expected) continue;
    const result = results[mode.id];
    if (!result) return "pending";
    const httpOk = expected.httpRequests === undefined || result.httpRequests === expected.httpRequests;
    const sqlOk = expected.sqlQueries === undefined || result.sql.length === expected.sqlQueries;
    if (!httpOk || !sqlOk) status = "mismatch";
  }
  return status;
}

const statusChip = {
  pending: { label: "Run all modes to check", color: "default" },
  confirmed: { label: "Hypothesis confirmed", color: "success" },
  mismatch: { label: "Did not match the hypothesis", color: "error" },
} as const;

// The layout every screen shares: state the hypothesis, run each mode, compare
// the numbers, and see what each mode sent to the server and to the database.
export function ComparisonView({ title, intro, hypothesis, explanation, note, modes, settings, environment }: Props) {
  const { results, runningId, error, run, runAll } = useRuns(modes, settings);
  const [selectedId, setSelectedId] = useState(modes[0].id);
  const selected = modes.find((mode) => mode.id === selectedId) ?? modes[0];
  const selectedResult = results[selected.id];
  const status = statusChip[hypothesisStatus(modes, results)];

  async function runMode(mode: Mode) {
    setSelectedId(mode.id);
    await run(mode);
  }

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", flex: 1, minWidth: 0 }}>
      <Box component="section" sx={{ flex: "999 1 560px", minWidth: 0, p: 3, display: "grid", gap: 2.5, alignContent: "start" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <Box>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
              {title}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: "72ch" }}>
              {intro}
            </Typography>
          </Box>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={selected.id}
            onChange={(_event, modeId: string | null) => modeId && setSelectedId(modeId)}
            aria-label="Mode"
            sx={{ flexWrap: "wrap" }}
          >
            {modes.map((mode) => (
              <ToggleButton key={mode.id} value={mode.id} sx={{ whiteSpace: "nowrap" }}>
                {mode.shortLabel}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>

        <Paper variant="outlined" sx={{ p: 2, display: "flex", gap: 1.5, alignItems: "flex-start", bgcolor: "#EEF4FC", borderColor: "#C5D7F2" }}>
          <Chip label="Hypothesis" size="small" color="primary" variant="outlined" sx={{ fontWeight: 600, bgcolor: "background.paper" }} />
          <Typography variant="body2" sx={{ maxWidth: "80ch", lineHeight: 1.6 }}>
            {hypothesis}
          </Typography>
        </Paper>

        {error && <Alert severity="error">{error}</Alert>}

        <Paper variant="outlined" sx={{ overflow: "hidden" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
            <Typography variant="subtitle2" component="h3">
              Request: {selected.label}
            </Typography>
            <Button
              size="small"
              variant="contained"
              disableElevation
              disabled={runningId !== null}
              loading={runningId === selected.id}
              onClick={() => runMode(selected)}
            >
              Run
            </Button>
          </Box>
          <Box sx={{ p: 1.5 }}>
            <RequestView request={selected.request} />
          </Box>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="subtitle2" component="h3">
              Results
            </Typography>
            <Button size="small" variant="outlined" disabled={runningId !== null} onClick={runAll}>
              Run all
            </Button>
          </Box>
          <MetricsPanel modes={modes} results={results} runningId={runningId} onRun={runMode} />
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" component="h3" sx={{ mb: 1.5 }}>
            SQL queries
          </Typography>
          <SqlChart modes={modes} results={results} selected={selected} />
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: "#FFFDF4", borderColor: "#E2DCC2" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Typography variant="subtitle2" component="h3">
              Conclusion
            </Typography>
            <Chip label={status.label} size="small" color={status.color} />
          </Box>
          <Typography variant="body2" sx={{ mt: 1, maxWidth: "80ch", lineHeight: 1.6 }}>
            {explanation}
          </Typography>
        </Paper>

        {note && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ borderLeft: 3, borderColor: "divider", pl: 2, maxWidth: "80ch" }}
          >
            {note}
          </Typography>
        )}
      </Box>

      <Box
        component="aside"
        aria-label="Inspector"
        sx={{
          flex: "1 1 300px",
          maxWidth: { md: 360 },
          bgcolor: "background.paper",
          borderLeft: 1,
          borderColor: "divider",
          p: 2.5,
          display: "grid",
          gap: 3,
          alignContent: "start",
        }}
      >
        {environment}

        <Box>
          <InspectorHeading>Last run: {selected.shortLabel}</InspectorHeading>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1 }}>
            <Stat label="HTTP requests" value={selectedResult?.httpRequests} />
            <Stat label="SQL queries" value={selectedResult?.sql.length} />
            <Stat label="Time" value={selectedResult && formatMs(selectedResult.totalMs)} />
            <Stat label="Transferred" value={selectedResult && formatBytes(selectedResult.transferBytes)} />
          </Box>
        </Box>

        <Box>
          <InspectorHeading>SQL log</InspectorHeading>
          <SqlLog result={selectedResult} />
        </Box>
      </Box>
    </Box>
  );
}

export function InspectorHeading({ children }: { children: ReactNode }) {
  return (
    <Typography
      variant="caption"
      component="h3"
      sx={{ display: "block", mb: 1, fontWeight: 600, color: "text.secondary", letterSpacing: "0.05em", textTransform: "uppercase" }}
    >
      {children}
    </Typography>
  );
}

function Stat({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <Box sx={{ bgcolor: "grey.100", borderRadius: 1, p: 1.25 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography sx={{ fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{value ?? "-"}</Typography>
    </Box>
  );
}
