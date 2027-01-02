// Props that make a non-button element work like a button with the mouse and
// the keyboard: Tab reaches it, Enter and Space press it.
export const pressable = (onPress) => ({
  role: "button",
  tabIndex: 0,
  onClick: onPress,
  onKeyDown: (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); // Space would scroll the page
    if (!e.repeat) onPress(e);
  },
});
