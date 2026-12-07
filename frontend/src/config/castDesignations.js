// Designation groups for the cast. The Admin form builds its <select> from
// this list, and the public Cast page uses the same groups to decide who is
// in front of the camera and who is behind it, so the two never drift apart.
export const DESIGNATION_GROUPS = [
  {
    label: "Acting & Performance",
    options: ["Lead Actor", "Lead Actress", "Actor", "Actress", "Supporting Actor", "Supporting Actress", "Comedian", "Cameo Artist"],
  },
  {
    label: "Direction",
    options: ["Director", "Assistant Director", "Associate Director", "Creative Director"],
  },
  {
    label: "Camera & Lighting",
    options: [
      "Director of Photography (DOP)", "Camera Operator", "Cameraman", "Camera Assistant",
      "Cinematographer", "Focus Puller", "Gaffer", "Lighting Technician",
    ],
  },
  {
    label: "Writing",
    options: ["Screenplay Writer", "Story Writer", "Script Writer", "Dialogue Writer"],
  },
  {
    label: "Production",
    options: ["Producer", "Executive Producer", "Line Producer", "Production Manager", "Production Assistant"],
  },
  {
    label: "Editing & Visual Effects",
    options: ["Film Editor", "Video Editor", "Assistant Editor", "Colourist", "VFX Artist"],
  },
  {
    label: "Sound & Music",
    options: ["Music Director", "Sound Designer", "Sound Engineer", "Background Score Composer", "Playback Singer"],
  },
  {
    label: "Creative & Other",
    options: [
      "Choreographer", "Stunt Coordinator", "Costume Designer", "Makeup Artist", "Art Director",
      "Stylist", "Content Creator", "Other",
    ],
  },
];

const FALLBACK = DESIGNATION_GROUPS[DESIGNATION_GROUPS.length - 1];

// Which group a stored designation belongs to (unknown values go to the last group).
export function groupForDesignation(designation) {
  const value = (designation || "").trim().toLowerCase();
  return (
    DESIGNATION_GROUPS.find((group) => group.options.some((option) => option.toLowerCase() === value)) || FALLBACK
  );
}
