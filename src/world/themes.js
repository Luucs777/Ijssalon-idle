// Kleuren per locatie-thema: grond, plein-tegels, lucht.
export const THEMES = {
  village: { ground: 0x8fcf7e, tiles: ['#EBDCC0', '#FFF4DC', '#FCEFD3', '#FFF7E6', '#F9EBCC'], curb: 0xe7d3b0, sky: ['#8fd3f4', '#cdeee9', '#fff1d6'], fog: 0xbfe8f2 },
  beach: { ground: 0xf3dca4, tiles: ['#E8C98E', '#F7E3B5', '#F3DBA6', '#FAEBC4', '#F1D69C'], curb: 0xe2c286, sky: ['#5fc8f0', '#b9ecf7', '#fff3d1'], fog: 0xb9ecf7, sea: 0x4cc3e0 },
  city: { ground: 0x9ec990, tiles: ['#B9B2A8', '#D8D2C8', '#CFC8BD', '#E1DBD1', '#C9C1B5'], curb: 0x9d958a, sky: ['#9fc9e8', '#d6e8ef', '#f4ecdf'], fog: 0xd6e8ef, canal: 0x5aa7c7 },
  fair: { ground: 0x95d47f, tiles: ['#E9C7D8', '#FFE4F0', '#FBDCEA', '#FFF0F6', '#F6D4E3'], curb: 0xe2b3c8, sky: ['#9ad6ff', '#e4d9ff', '#ffe9f4'], fog: 0xe4d9ff },
  snow: { ground: 0xf4f8fb, tiles: ['#D5DEE6', '#EEF3F7', '#E6EDF2', '#F7FAFC', '#E0E8EF'], curb: 0xc9d4de, sky: ['#9cc9ec', '#dbeaf5', '#f7fbff'], fog: 0xdbeaf5 },
  factory: { ground: 0xb7b9a8, tiles: ['#A7A9AD', '#C9CBCF', '#BFC1C5', '#D3D5D9', '#B5B7BB'], curb: 0x8e9095, sky: ['#a8c6dc', '#d8e2ea', '#efe7dc'], fog: 0xd8e2ea },
  moon: { ground: 0x8d8aa6, tiles: ['#77748F', '#A7A3C2', '#9C98B8', '#B3AFCC', '#908CAB'], curb: 0x6c6987, sky: ['#120f2b', '#2b2650', '#5a4f8a'], fog: 0x2b2650 },
};
export const themeOf = (id) => THEMES[id] ?? THEMES.village;
