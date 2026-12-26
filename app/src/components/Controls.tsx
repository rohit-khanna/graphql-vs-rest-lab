import { Box, MenuItem, Slider, TextField, Typography } from "@mui/material";
import type { Settings } from "../api.ts";
import { InspectorHeading } from "./ComparisonView.tsx";

type Props = {
  settings: Settings;
  onChange: (settings: Settings) => void;
};

// Starting points, so users do not have to guess good slider values.
const presets: { id: string; label: string; settings: Settings }[] = [
  { id: "localhost", label: "Localhost", settings: { networkLatencyMs: 0, dbLatencyMs: 0 } },
  { id: "slow-db", label: "Slow database", settings: { networkLatencyMs: 0, dbLatencyMs: 20 } },
  { id: "mobile", label: "Mobile network", settings: { networkLatencyMs: 150, dbLatencyMs: 0 } },
  { id: "both", label: "Both slow", settings: { networkLatencyMs: 150, dbLatencyMs: 20 } },
];

const CUSTOM = "custom";

// Localhost is so fast that every API style looks free. These sliders add
// waiting time on the server, so the cost of extra requests and queries shows up.
export function Controls({ settings, onChange }: Props) {
  // A preset is shown as selected only while the sliders match it exactly.
  const activePreset = presets.find(
    (preset) =>
      preset.settings.networkLatencyMs === settings.networkLatencyMs &&
      preset.settings.dbLatencyMs === settings.dbLatencyMs,
  );

  return (
    <Box>
      <InspectorHeading>Environment</InspectorHeading>
      <TextField
        select
        fullWidth
        size="small"
        label="Preset"
        value={activePreset?.id ?? CUSTOM}
        onChange={(event) => {
          const preset = presets.find((p) => p.id === event.target.value);
          if (preset) onChange(preset.settings);
        }}
      >
        {presets.map((preset) => (
          <MenuItem key={preset.id} value={preset.id}>
            {preset.label}
          </MenuItem>
        ))}
        <MenuItem value={CUSTOM} disabled>
          Custom
        </MenuItem>
      </TextField>
      <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
        <LatencySlider
          label="Network"
          help="Added once per HTTP request"
          value={settings.networkLatencyMs}
          max={200}
          step={10}
          onChange={(networkLatencyMs) => onChange({ ...settings, networkLatencyMs })}
        />
        <LatencySlider
          label="Database"
          help="Added once per SQL query"
          value={settings.dbLatencyMs}
          max={50}
          step={5}
          onChange={(dbLatencyMs) => onChange({ ...settings, dbLatencyMs })}
        />
      </Box>
    </Box>
  );
}

type SliderProps = {
  label: string;
  help: string;
  value: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

function LatencySlider({ label, help, value, max, step, onChange }: SliderProps) {
  const id = `latency-${label.toLowerCase()}`;
  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Typography id={id} variant="body2" sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {value} ms
        </Typography>
      </Box>
      <Slider
        aria-labelledby={id}
        value={value}
        min={0}
        max={max}
        step={step}
        size="small"
        onChange={(_event, next) => onChange(next as number)}
      />
      <Typography variant="caption" color="text.secondary">
        {help}
      </Typography>
    </Box>
  );
}
