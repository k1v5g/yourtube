const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const isdefaultavatar = (image) => !image || image.includes("github.com/shadcn.png");

export const makeavatar = (name = "", seed = "") => {
  const hue = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const initials = escape(
    (name.trim() || seed)
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => [...word][0])
      .join("")
      .toUpperCase()
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="hsl(${hue} 45% 42%)"/><text x="48" y="50" text-anchor="middle" dominant-baseline="central" font-family="Inter,Arial,sans-serif" font-size="38" font-weight="600" fill="#fff">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};
