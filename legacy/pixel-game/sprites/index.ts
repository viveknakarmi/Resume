/**
 * sprites/index.ts
 *
 * Procedural pixel-art sprites for Vivek (in all era outfits),
 * vehicles (Bicycle, Car, Parachute, Jetpack), projectiles,
 * bugs, team followers, and interactive level props.
 */

export interface SpriteDefinition {
  width: number;
  height: number;
  matrix: string[];
}

// 14x20 Character: Vivek Idle
export const SPRITE_VIVEK_IDLE: SpriteDefinition = {
  width: 14,
  height: 20,
  matrix: [
    '....HHHHHH....',
    '...HHHHHHHH...',
    '..HHHHHHHHHH..',
    '..HSSFSFFFSH..',
    '..SSFSFFFFSS..',
    '..SSESFEFFSS..',
    '..SSSSSSSSSS..',
    '...NNLLNN.....',
    '..TCTTLTTCTT..',
    '.TTCTTLTTCTT..',
    '.TTTTLLTTTTT..',
    '.TTTTLLTTTTT..',
    '..TTTTTTTTTT..',
    '...PPPPPPPP...',
    '...PPPPPPPP...',
    '...PP....PP...',
    '...PP....PP...',
    '...PP....PP...',
    '..BBB....BBB..',
    '.BBBB....BBBB.',
  ],
};

// Vivek Run Frame 1
export const SPRITE_VIVEK_RUN_1: SpriteDefinition = {
  width: 14,
  height: 20,
  matrix: [
    '....HHHHHH....',
    '...HHHHHHHH...',
    '..HHHHHHHHHH..',
    '..HSSFSFFFSH..',
    '..SSFSFFFFSS..',
    '..SSESFEFFSS..',
    '..SSSSSSSSSS..',
    '...NNLLNN.....',
    '..TCTTLTTCTT..',
    '.TTCTTLTTCTT..',
    '.TTTTLLTTTTT..',
    '..TTTLLTTTT...',
    '..TTTTTTTT....',
    '...PP..PPPP...',
    '..PP....PPP...',
    '..PP.....PP...',
    '.PP.......PP..',
    '.PP.......PP..',
    'BBB........BBB',
    'BBB........BBB',
  ],
};

// Vivek Run Frame 2
export const SPRITE_VIVEK_RUN_2: SpriteDefinition = {
  width: 14,
  height: 20,
  matrix: [
    '....HHHHHH....',
    '...HHHHHHHH...',
    '..HHHHHHHHHH..',
    '..HSSFSFFFSH..',
    '..SSFSFFFFSS..',
    '..SSESFEFFSS..',
    '..SSSSSSSSSS..',
    '...NNLLNN.....',
    '..TCTTLTTCTT..',
    '.TTCTTLTTCTT..',
    '.TTTTLLTTTTT..',
    '.TTTTLLTTTTT..',
    '..TTTTTTTTTT..',
    '...PPPPPPPP...',
    '...PPPPPPPP...',
    '...PPPPPPPP...',
    '....PP..PP....',
    '....PP..PP....',
    '...BBB..BBB...',
    '...BBB..BBB...',
  ],
};

// Vivek Jump Frame
export const SPRITE_VIVEK_JUMP: SpriteDefinition = {
  width: 14,
  height: 20,
  matrix: [
    '....HHHHHH....',
    '...HHHHHHHH...',
    '..HHHHHHHHHH..',
    '..HSSFSFFFSH..',
    '..SSFSFFFFSS..',
    '..SSESFEFFSS..',
    '..SSSSSSSSSS..',
    '...NNLLNN.....',
    '.TTTCTTLTTCT..',
    'TTTTCTTLTTCTTT',
    '.TTTTTLLTTTT..',
    '..TTTTLLTTT...',
    '...TTTTTTTT...',
    '....PPPPPP....',
    '...PPPPPPPP...',
    '..PPP....PPP..',
    '..PPP....PPP..',
    '..BBB....BBB..',
    '.BBBB....BBBB.',
    '..............',
  ],
};

// Bicycle with Vivek riding (24x20)
export const SPRITE_BICYCLE_RIDER: SpriteDefinition = {
  width: 24,
  height: 20,
  matrix: [
    '......HHHHHH............',
    '.....HHHHHHHH...........',
    '....HSSESFEFSH..........',
    '....SSSSSSSSSS..........',
    '....TCTTTTTCTT..........',
    '....TTTTTTTTTT...FF.....', // F = Handlebars
    '.....PPPPPPPP...FFFF....',
    '.....PP....PP....FF.....',
    '....BBB....BBB...FF.....',
    '....MM......MM...FF.....', // Pedals / Frame
    '...MMMMMMMMMMMMMMMM.....', // Bike crossbar
    '..MM..MM......MM..MM....',
    '.WW....MM....MM....WW...', // W = Wheels
    'WWWW....MM..MM....WWWW..',
    'WW.WW....MMMM....WW.WW..',
    'WW.WW.....MM.....WW.WW..',
    'WW.WW............WW.WW..',
    'WWWW..............WWWW..',
    '.WW................WW...',
    '........................',
  ],
};

// Corporate Sedan Car (36x18)
export const SPRITE_CAR: SpriteDefinition = {
  width: 36,
  height: 18,
  matrix: [
    '..........CCCCCCCCCCCC..............', // Cabin roof
    '........CCCCCCCCCCCCCCCC............',
    '.......CCGGGGGGGGGGGGGGCC...........', // Glass
    '......CCGGGGGGGGGGGGGGGGCC..........',
    '..CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC...', // Body
    '.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC..',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.',
    'LLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCLL.', // Lights
    'LLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCLL.',
    '.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC..',
    '..CCC..WWWWWW........WWWWWW..CCC....', // Wheel wells
    '......WWWWWWWW......WWWWWWWW........',
    '......WWWWWWWW......WWWWWWWW........',
    '......WW.RR.WW......WW.RR.WW........', // Hubcaps
    '......WW.RR.WW......WW.RR.WW........',
    '.......WWWWWW........WWWWWW.........',
    '........WWWW..........WWWW..........',
  ],
};

// Parachute (28x16)
export const SPRITE_PARACHUTE: SpriteDefinition = {
  width: 28,
  height: 16,
  matrix: [
    '.........PPPPPPPPPP.........',
    '.....PPPPPPPPPPPPPPPPPP.....',
    '...PPPPPP..PPPPPP..PPPPPP...',
    '..PPPPPP....PPPP....PPPPPP..',
    '.PPPPPP......PP......PPPPPP.',
    'PPPPPP................PPPPPP',
    'PP..PP................PP..PP',
    'P....P................P....P',
    '......S..............S......', // Strings (S)
    '.......S............S.......',
    '........S..........S........',
    '.........S........S.........',
    '..........S......S..........',
    '...........S....S...........',
    '............S..S............',
    '.............SS.............',
  ],
};

// Jetpack with exhaust fire (16x16)
export const SPRITE_JETPACK: SpriteDefinition = {
  width: 16,
  height: 16,
  matrix: [
    '..MMMM....MMMM..', // Metal tanks
    '.MMMMMM..MMMMMM.',
    '.MMCCMM..MMCCMM.',
    '.MMCCMM..MMCCMM.',
    '.MMMMMM..MMMMMM.',
    '.MMMMMM..MMMMMM.',
    '..MMMM....MMMM..',
    '...NN......NN...', // Nozzles
    '...NN......NN...',
    '..FFFF....FFFF..', // Flame
    '.FFFFFF..FFFFFF.',
    '.FFFFFF..FFFFFF.',
    '..FFFF....FFFF..',
    '...YY......YY...', // Yellow core
    '....Y......Y....',
    '................',
  ],
};

// Payslip Projectile (10x8)
export const SPRITE_PAYSLIP: SpriteDefinition = {
  width: 10,
  height: 8,
  matrix: [
    '.WWWWWWWW.',
    'WWWWWWWWWW',
    'WW.BBBB.WW',
    'WW......WW',
    'WW.BBBB.WW',
    'WW......WW',
    'WWWWWWWWWW',
    '.WWWWWWWW.',
  ],
};

// Macro Laser Ray / Bullet (8x4)
export const SPRITE_MACRO_RAY: SpriteDefinition = {
  width: 8,
  height: 4,
  matrix: [
    '..RRRR..',
    'RRGGGGYY',
    'RRGGGGYY',
    '..RRRR..',
  ],
};

// Data Error Bug (14x12)
export const SPRITE_BUG: SpriteDefinition = {
  width: 14,
  height: 12,
  matrix: [
    'L....L....L..L', // Legs / Antennae
    '.L...E....E..L',
    '..RRRRRRRRRR..', // Red Glitch Body
    '..RREERRRRERR.',
    '.RRRRRRRRRRRR.',
    '.RRRRRRRRRRRR.',
    '..RRRRRRRRRR..',
    '..RR..RR..RR..',
    '.L.L..LL..L.L.',
    'L..L......L..L',
    '..............',
    '..............',
  ],
};

// Team Follower Coworker (12x18)
export const SPRITE_TEAMMATE: SpriteDefinition = {
  width: 12,
  height: 18,
  matrix: [
    '...HHHHHH...',
    '..HHHHHHHH..',
    '..HSSESSEH..',
    '..SSSSSSSS..',
    '...NNNNNN...',
    '..TCTTTCTT..',
    '.TTCTTTCTT..',
    '.TTTTTTTTT..',
    '..TTTTTTTT..',
    '...PPPPPP...',
    '...PPPPPP...',
    '...PP..PP...',
    '...PP..PP...',
    '...PP..PP...',
    '...PP..PP...',
    '..BBB..BBB..',
    '..BBB..BBB..',
    '............',
  ],
};

// Bank Statement Document Sheet (12x14)
export const SPRITE_BANK_STATEMENT: SpriteDefinition = {
  width: 12,
  height: 14,
  matrix: [
    '..WWWWWWWW..',
    '.WWWWWWWWWW.',
    'WWWWWWWWWWWW',
    'WW.BBBBBB.WW',
    'WW.BBBBBB.WW',
    'WW........WW',
    'WW.BBBB.B.WW',
    'WW.BBBB.B.WW',
    'WW........WW',
    'WW.B.BBBB.WW',
    'WW.B.BBBB.WW',
    'WWWWWWWWWWWW',
    '.WWWWWWWWWW.',
    '..WWWWWWWW..',
  ],
};

// Navision Journal Ledger / Computer Terminal (16x16)
export const SPRITE_NAVISION_TERMINAL: SpriteDefinition = {
  width: 16,
  height: 16,
  matrix: [
    '..CCCCCCCCCCCC..',
    '.CCCCCCCCCCCCCC.',
    'CCGGGGGGGGGGGGCC',
    'CCG..NAV-2013GCC',
    'CCGGGGGGGGGGGGCC',
    'CCG.DB.CR.BALGCC',
    'CCG..........GCC',
    'CCGGGGGGGGGGGGCC',
    '.CCCCCCCCCCCCCC.',
    '..CCCCCCCCCCCC..',
    '......CCCC......',
    '.....CCCCCC.....',
    '...KKKKKKKKKK...',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
};

// Office Desk (24x14)
export const SPRITE_OFFICE_DESK: SpriteDefinition = {
  width: 24,
  height: 14,
  matrix: [
    'DDDDDDDDDDDDDDDDDDDDDDDD',
    'DDDDDDDDDDDDDDDDDDDDDDDD',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
    '..LL..............LL.FFF',
  ],
};

// Chapter Exit Door (18x28)
export const SPRITE_EXIT_DOOR: SpriteDefinition = {
  width: 18,
  height: 28,
  matrix: [
    '..FFFFFFFFFFFFFF..',
    '.FFFFFFFFFFFFFFFF.',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDD.EXIT.NEXTDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDD.KDDDDFF',
    'FFDDDDDDDD.KDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFDDDDDDDDDDDDDDFF',
    'FFFFFFFFFFFFFFFFFF',
  ],
};

// Skill Diskette / Crystal Pickup (12x12)
export const SPRITE_SKILL_PICKUP: SpriteDefinition = {
  width: 12,
  height: 12,
  matrix: [
    '.SSSSSSSSSS.',
    'SSSSSSSSSSSS',
    'SS..SSSS..SS',
    'SS..SSSS..SS',
    'SSSSSSSSSSSS',
    'SSSSLLLLSSSS',
    'SSSSLLLLSSSS',
    'SSSSLLLLSSSS',
    'SSSSLLLLSSSS',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
    '.SSSSSSSSSS.',
  ],
};

// NPC Supervisor / Coworker (14x20)
export const SPRITE_COWORKER: SpriteDefinition = {
  width: 14,
  height: 20,
  matrix: [
    '...HHHHHHH....',
    '..HHHHHHHHH...',
    '..HHSSFSFFSH..',
    '..SSFSFFFFSS..',
    '..SSESFEFFSS..',
    '..SSSSSSSSSS..',
    '...NNNNNN.....',
    '..WWWWWWWWWW..',
    '.WWWWWWWWWWWW.',
    '.WWWWWWWWWWWW.',
    '.WWWWWWWWWWWW.',
    '..WWWWWWWWWW..',
    '...BBBBBBBB...',
    '...BBBBBBBB...',
    '...BB....BB...',
    '...BB....BB...',
    '...BB....BB...',
    '...BB....BB...',
    '..XXXX..XXXX..',
    '..XXXX..XXXX..',
  ],
};

// Agent AI Core / Orb (12x12)
export const SPRITE_AGENT_CORE: SpriteDefinition = {
  width: 12,
  height: 12,
  matrix: [
    '....AAAA....',
    '..AAAAAAAA..',
    '.AAAAEEAAAA.',
    '.AAEEEEEEAA.',
    'AAEEGGGEEAA.',
    'AAEEGGGEEAA.',
    'AAEEGGGEEAA.',
    '.AAEEEEEEAA.',
    '.AAAAEEAAAA.',
    '..AAAAAAAA..',
    '....AAAA....',
    '............',
  ],
};
