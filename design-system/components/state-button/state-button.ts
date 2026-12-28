/** A button that opens an activity and shows whether it is open, done or locked. */

export type ButtonState = "open" | "done" | "locked";

export interface StateButtonOptions {
  state: ButtonState;
  title: string;
  /** The state in a few words, shown under the title. */
  status: string;
  /** Read by screen readers after the status, when the status alone does not tell the state. */
  hiddenText?: string;
  /** SVG or `<img>` markup, inserted as is: never pass text written by a user. */
  icon?: string;
  onPress: () => void;
}

export function createStateButton(options: StateButtonOptions): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ds-state-button";
  button.dataset.state = options.state;
  button.disabled = options.state === "locked";
  button.addEventListener("click", options.onPress);

  const icon = part("icon");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = options.icon ?? "";
  button.append(icon, part("title", options.title), part("status", options.status));
  if (options.hiddenText) button.append(part("hidden", options.hiddenText));
  return button;
}

function part(name: string, text = ""): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = `ds-state-button-${name}`;
  span.textContent = text;
  return span;
}
