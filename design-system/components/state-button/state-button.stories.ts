import type { Meta, StoryObj } from "@storybook/html-vite";
import { fn } from "storybook/test";
import { createStateButton, type StateButtonOptions } from "./state-button";
import "./state-button.css";

const DIAL =
  '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" /><path d="M24 24V11M24 24l9 6" /></svg>';

const meta: Meta<StateButtonOptions> = {
  title: "Components/State button",
  render: createStateButton,
  argTypes: { state: { control: "inline-radio", options: ["open", "done", "locked"] } },
  args: { icon: DIAL, onPress: fn() },
};
export default meta;

type Story = StoryObj<StateButtonOptions>;

export const Open: Story = {
  args: {
    state: "open",
    title: "Lighthouse",
    status: "Light the lamp",
    label: "Lighthouse. Light the lamp. Open.",
  },
};

export const Done: Story = {
  args: {
    state: "done",
    title: "Lighthouse",
    status: "done · 100 points",
    label: "Lighthouse. done · 100 points.",
  },
};

export const Locked: Story = {
  args: {
    state: "locked",
    title: "Harbour gate",
    status: "locked · the other three first",
    label: "Harbour gate. Locked · the other three first.",
  },
};

/** A long name in a narrow column, as on a phone. */
export const LongText: Story = {
  args: {
    state: "open",
    title: "Observatory of the constellations",
    status: "Point the telescope north",
    label: "Observatory of the constellations. Point the telescope north. Open.",
  },
  render: (options) => {
    const column = document.createElement("div");
    column.style.width = "170px";
    const button = createStateButton(options);
    button.style.width = "100%";
    column.append(button);
    return column;
  },
};
