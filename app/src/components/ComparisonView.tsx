import { useState, type ReactNode } from "react";
import { Alert, Box, Button, Paper, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import type { Settings } from "../api.ts";
import { useRuns, type Mode } from "../useRuns.ts";
import { MetricsPanel } from "./MetricsPanel.tsx";
import { RequestView } from "./RequestView.tsx";
import { SqlLog } from "./SqlLog.tsx";

type Props = {
  title: string;
  intro: ReactNode;
  // What the numbers should show, and why.
  explanation: ReactNode;
  // An honest caveat about the result.
  note?: ReactNode;
  modes: Mode[];
  settings: Settings;
};

// The layout every screen shares: run each mode, compare the numbers,
// and see what each mode sent to the server and to the database.
export function ComparisonView({ title, intro, explanation, note, modes, settings }: Props) {
  const { results, runningId, error, run, runAll } = useRuns(modes, settings);
  const [detailsModeId, setDetailsModeId] = useState(modes[0].id);
  const detailsMode = modes.find((mode) => mode.id === detailsModeId) ?? modes[0];

  async function runMode(mode: Mode) {
    setDetailsModeId(mode.id);
    await run(mode);
  }

  return (
    <Box component="section" sx={{ display: "grid", gap: 2.5 }}>
      <Box>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: "72ch" }}>
          {intro}
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "1fr", lg: "3fr 2fr" }, alignItems: "start" }}>
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="subtitle2" component="h3">
              Results
            </Typography>
            <Button size="small" variant="contained" disableElevation disabled={runningId !== null} onClick={runAll}>
              Run all
            </Button>
          </Box>
          <MetricsPanel modes={modes} results={results} runningId={runningId} onRun={runMode} />
          <Typography variant="body2" sx={{ mt: 2, maxWidth: "72ch" }}>
            {explanation}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, display: "grid", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
            <Typography variant="subtitle2" component="h3">
              Details
            </Typography>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={detailsMode.id}
              onChange={(_event, modeId: string | null) => modeId && setDetailsModeId(modeId)}
              aria-label="Show details for"
            >
              {modes.map((mode) => (
                <ToggleButton key={mode.id} value={mode.id} sx={{ py: 0.25, whiteSpace: "nowrap" }}>
                  {mode.shortLabel}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <Box>
            <Typography variant="caption" component="h4" color="text.secondary" sx={{ mb: 0.75 }}>
              Request
            </Typography>
            <RequestView request={detailsMode.request} />
          </Box>

          <Box>
            <Typography variant="caption" component="h4" color="text.secondary" sx={{ mb: 0.75 }}>
              SQL log
            </Typography>
            <SqlLog result={results[detailsMode.id]} />
          </Box>
        </Paper>
      </Box>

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
  );
}
