const PATHS = {
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z",
  activity: "M4 6h16M4 12h16M4 18h10",
  plan: "M5 4h14v17H5zM5 9h14M9 2v4M15 2v4",
  wealth: "M4 20V11M10 20V5M16 20v-7M22 20H2",
  learn: "M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14",
  ask: "M4 4h16v12h-8l-5 4v-4H4zM9.5 8.5a2.5 2 0 1 1 2.5 2.2v.6M12 13.3v.1",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 4-6 8-6s8 2 8 6",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18"
};

function Icon({ name, size = 22 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export default Icon;
