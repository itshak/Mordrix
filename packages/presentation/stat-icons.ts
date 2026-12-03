export type StatKey='attack'|'armor'|'speed'|'clarity'|'health'|'crit'|'dodge'|'stealth'|'evade'|'shield'|'parry'|'souls'|'poison'|'curse'|'blast'|'piercing';
export const statLabels:Record<StatKey,string>={attack:'Attack',armor:'Defense',speed:'Speed',clarity:'Clarity',health:'Max health',crit:'Critical chance',dodge:'Dodge',stealth:'Stealth',evade:'Stealth',shield:'Shield',parry:'Parry',souls:'Souls',poison:'Poison',curse:'Curse resistance',blast:'Explosion',piercing:'Piercing'};
export const statColors:Record<StatKey,string>={attack:'#ff817f',armor:'#74cefa',speed:'#f5d270',clarity:'#cbb9ff',health:'#f584bc',crit:'#ffc583',dodge:'#a6ddff',stealth:'#b9e1a8',evade:'#b9e1a8',shield:'#8ec9f2',parry:'#c5b3a0',souls:'#79edcf',poison:'#9cdb83',curse:'#cbb9ff',blast:'#ff9e73',piercing:'#f5cd9b'};
export const statShapes:Record<StatKey,string>={
 attack:'M19 3l2 2-1 5-9 9-2-2 9-9 1-5z M5 12l7 7-2 2-2-2-3 3-2-2 3-3-3-3z',
 armor:'M12 2l9 4v7c0 4-5 8-9 10-4-2-9-6-9-10V6z M12 5L6 8v5c0 2 3 5 6 7z',
 speed:'M3 4h6l6 8-6 8H3l6-8z M12 4h6l6 8-6 8h-6l6-8z',
 clarity:'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
 health:'M12 21L3 12C-3 5 6-2 12 6 18-2 27 5 21 12z',
 crit:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
 dodge:'M15 1L3 13h8l-2 10 12-14h-8z',
 stealth:'M12 2L23 19H1z M12 7l-6 10h12z',
 evade:'M12 2L23 19H1z M12 7l-6 10h12z',
 shield:'M12 2l9 4v7c0 4-5 8-9 10-4-2-9-6-9-10V6z M9 8h6v8H9z',
 parry:'M12 2l10 10-10 10L2 12z M12 7l5 5-5 5-5-5z',
 souls:'M12 2a9 9 0 0 0-6 16v3h12v-3a9 9 0 0 0-6-16z M8 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M16 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M11 14h2v3h-2z',
 poison:'M12 1C9 6 4 10 4 15a8 8 0 0 0 16 0c0-5-5-9-8-14z M9 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
 blast:'M12 1l2 7 6-5-2 7 6 2-6 3 3 7-7-4-2 6-3-6-7 3 3-7-5-2 6-3-2-6 6 5z',
 piercing:'M21 2l-2 9-4-3-10 13-2-2L13 6l-3-4z',
 curse:'M17 2A10 10 0 1 0 22 17C12 21 5 11 17 2z'
};
