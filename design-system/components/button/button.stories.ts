import type { Meta, StoryObj } from "@storybook/html-vite";
import "./button.css";

interface ButtonArgs {
  weight: "primary" | "secondary" | "text";
  text: string;
  disabled: boolean;
}

const meta: Meta<ButtonArgs> = {
  title: "Components/Button",
  render: ({ weight, text, disabled }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `ds-button-${weight}`;
    button.textContent = text;
    button.disabled = disabled;
    return button;
  },
  argTypes: { weight: { control: "inline-radio", options: ["primary", "secondary", "text"] } },
  args: { disabled: false },
};
export default meta;

type Story = StoryObj<ButtonArgs>;

export const Primary: Story = { args: { weight: "primary", text: "Start" } };
export const Secondary: Story = { args: { weight: "secondary", text: "Cancel" } };
export const Text: Story = { args: { weight: "text", text: "Skip" } };
export const Disabled: Story = { args: { weight: "primary", text: "Check", disabled: true } };
export const LongText: Story = {
  args: { weight: "primary", text: "Check the answer and light the lamp at the top of the tower" },
};
