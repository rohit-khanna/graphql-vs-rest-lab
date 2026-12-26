import { useState } from "react";
import { Box, Container, Tab, Tabs, Typography } from "@mui/material";
import type { Settings } from "./api.ts";
import { Controls } from "./components/Controls.tsx";
import { DeviceList } from "./screens/DeviceList.tsx";
import { DeviceDetail } from "./screens/DeviceDetail.tsx";
import { ModelLookup } from "./screens/ModelLookup.tsx";
import { NPlusOneLab } from "./screens/NPlusOneLab.tsx";

// In the order of SPEC.md section 9.
const screens = [
  { id: "device-list", label: "Device list", Component: DeviceList },
  { id: "device-detail", label: "Device detail", Component: DeviceDetail },
  { id: "model-lookup", label: "Model lookup", Component: ModelLookup },
  { id: "n-plus-one", label: "N+1 lab", Component: NPlusOneLab },
];

export function App() {
  const [settings, setSettings] = useState<Settings>({ networkLatencyMs: 0, dbLatencyMs: 0 });
  const [screenId, setScreenId] = useState(screens[0].id);
  const screen = screens.find((s) => s.id === screenId) ?? screens[0];

  return (
    <Container maxWidth="xl" sx={{ py: 4, display: "grid", gap: 3 }}>
      <Box component="header">
        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          GraphQL vs REST Lab
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          The same device data loaded three ways: REST, GraphQL, and GraphQL with DataLoader.
        </Typography>
      </Box>

      <Controls settings={settings} onChange={setSettings} />

      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs value={screenId} onChange={(_event, id: string) => setScreenId(id)}>
          {screens.map((s) => (
            <Tab key={s.id} value={s.id} label={s.label} />
          ))}
        </Tabs>
      </Box>

      <screen.Component settings={settings} />
    </Container>
  );
}
