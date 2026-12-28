import type { Decorator, Preview } from "@storybook/html-vite";
import "../themes/kenney/theme.css";
import "../themes/plain/theme.css";
import "./preview.css";

const withTheme: Decorator = (story, { globals }) => {
  document.documentElement.dataset.dsTheme = String(globals.theme);
  return story();
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        items: ["kenney", "plain"],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "kenney" },
  decorators: [withTheme],
  parameters: { a11y: { test: "error" } },
};
export default preview;
