import { useState } from "react";
import { Box, Tab, Tabs, Typography, useMediaQuery, useTheme } from "@mui/material";
import type { Settings } from "./api.ts";
import { Controls } from "./components/Controls.tsx";
import { DeviceList } from "./screens/DeviceList.tsx";
import { DeviceDetail } from "./screens/DeviceDetail.tsx";
import { ModelLookup } from "./screens/ModelLookup.tsx";
import { NPlusOneLab } from "./screens/NPlusOneLab.tsx";

// In the order of SPEC.md section 9.
const screens = [
  { id: "device-list", label: "Device list", topic: "Over-fetching", Component: DeviceList },
  { id: "device-detail", label: "Device detail", topic: "Round trips", Component: DeviceDetail },
  { id: "model-lookup", label: "Model lookup", topic: "Caching", Component: ModelLookup },
  { id: "n-plus-one", label: "N+1 lab", topic: "Batching", Component: NPlusOneLab },
];

export function App() {
  const [settings, setSettings] = useState<Settings>({ networkLatencyMs: 0, dbLatencyMs: 0 });
  const [screenId, setScreenId] = useState(screens[0].id);
  const screen = screens.find((s) => s.id === screenId) ?? screens[0];
  // Scenarios are a side menu on wide screens and a scrolling row on narrow ones.
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", bgcolor: "grey.50" }}>
      <Box
        component="header"
        sx={{ bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", px: 3, py: 1.5, display: "flex", alignItems: "baseline", gap: 1.5, flexWrap: "wrap" }}
      >
        <Typography variant="h6" component="h1" sx={{ fontWeight: 600 }}>
          GraphQL vs REST Lab
        </Typography>
        <Typography variant="body2" color="text.secondary">
          The same device data loaded three ways: REST, GraphQL, and GraphQL with DataLoader.
        </Typography>
      </Box>

      <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, flex: 1 }}>
        <Box
          component="nav"
          aria-label="Scenarios"
          sx={{ bgcolor: "background.paper", borderRight: { md: 1 }, borderBottom: { xs: 1, md: 0 }, borderColor: "divider", py: { md: 2 }, minWidth: { md: 220 } }}
        >
          <Tabs
            orientation={wide ? "vertical" : "horizontal"}
            variant={wide ? "standard" : "scrollable"}
            value={screenId}
            onChange={(_event, id: string) => setScreenId(id)}
          >
            {screens.map((s) => (
              <Tab
                key={s.id}
                value={s.id}
                sx={{ alignItems: "flex-start", textAlign: "left" }}
                label={
                  <Box>
                    <Box sx={{ fontWeight: 600 }}>{s.label}</Box>
                    <Box sx={{ fontSize: 12, color: "text.secondary" }}>{s.topic}</Box>
                  </Box>
                }
              />
            ))}
          </Tabs>
        </Box>

        <screen.Component settings={settings} environment={<Controls settings={settings} onChange={setSettings} />} />
      </Box>
    </Box>
  );
}
