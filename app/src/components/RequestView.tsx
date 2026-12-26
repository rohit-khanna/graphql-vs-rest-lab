import { Box } from "@mui/material";

// Shows what a mode sends: method, path, important headers and body.
export function RequestView({ request }: { request: string }) {
  return (
    <Box
      component="pre"
      sx={{
        m: 0,
        p: 1.5,
        bgcolor: "grey.50",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 13,
        lineHeight: 1.5,
        whiteSpace: "pre-wrap",
        maxHeight: 280,
        overflow: "auto",
      }}
    >
      {request}
    </Box>
  );
}
