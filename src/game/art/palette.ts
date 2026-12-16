/** Shared colour palette. Keep world, characters and UI on these values. */
export const C = {
  cream: 0xfff4e2,
  cream2: 0xf6e7cf,
  cream3: 0xeedcbf,
  blue: 0x8ec5e8,
  blue2: 0x5a9bd4,
  blue3: 0x3f7fb8,
  coral: 0xff7a6b,
  coral2: 0xe05a4c,
  yellow: 0xf5c95c,
  yellow2: 0xe0a93a,
  mint: 0x8ed9b8,
  mint2: 0x4fb48c,
  brown: 0xa9744f,
  brown2: 0x7a4e33,
  wood: 0xd9a66e,
  wood2: 0xc08850,
  navy: 0x23304a,
  navy2: 0x3a4a6b,
  white: 0xffffff,
  grey: 0xc9ced8,
  grey2: 0x9aa3b5,
  glass: 0xbfe3f5,
  green: 0x6cbf6a,
  green2: 0x3f9a4f,
} as const;

export const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
