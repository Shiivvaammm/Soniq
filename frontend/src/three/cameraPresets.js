export const PRESETS = {
  overview: { label: "Overview", position: [0, 3.4, 5.4], target: [0, 0.4, 0] },
  front:    { label: "Front",    position: [0, 1.2, 5.2], target: [0, 0.5, 0] },
  top:      { label: "Top",      position: [0, 5.6, 1.6], target: [0, 0.4, 0] },
  label:    { label: "Label",    position: [0, 1.3, 1.9], target: [0, 0.5, 0] },
  tonearm:  { label: "Tonearm",  position: [3.2, 2.2, 2.4], target: [1.2, 0.6, -0.6] },
};

export const PRESET_LIST = Object.entries(PRESETS).map(([id, p]) => ({
  id,
  label: p.label,
}));

// Where the camera starts before the intro fly-in
export const INTRO_POSITION = [-3.5, 5, 8];