// GoKarto: Teams, colours, sponsors and partner brands
const TEAMS = [
  ['Apex Crimson', 'dc0000', 'ffffff', 'dc0000', 'ffffff'],
  ['Papaya Velocity', 'ff8000', '1f1f23', 'ff8000', 'ff8000'],
  ['Midnight Bull', '16244f', 'e3002b', '16244f', 'e3002b'],
  ['Silver Comet GP', 'c3c9d1', '00d2be', '1b1b1f', '00d2be'],
  ['Emerald Racing', '00665e', 'cedc00', '00665e', '00665e'],
  ['Cobalt Works', '0090ff', 'ff87bc', '10204f', 'ff87bc'],
  ['Titan Ring', 'b9bcc0', 'f50537', '1b1b1d', 'f50537'],
  ['Glacier Motorsport', '0a3cc2', '64c4ff', '0a2a80', 'ffffff'],
  ['Atlas Works', 'eef0f3', 'e6002b', '1a1a1c', 'eef0f3'],
  ['Volt Junior', 'f4f6fb', '1e41ff', 'f4f6fb', '1e41ff']
];
// Original team badges and made-up sponsors, all drawn in code
const SPONSORS = [
  [
    'VOLTRA ENERGY/#ffd400/#14141a/bolt',
    'KESTREL AIR/#ffffff/#b0121f/wing',
    'PIXELNEST/#14141a/#ffffff/grid',
    'ORBIX/#b0121f/#ffffff/ring'
  ],
  [
    'ZESTLY/#ffffff/#e85d00/sun',
    'NIMBUSNET/#1f6feb/#ffffff/ring',
    'TRAILHEAD/#1d3b2a/#ffe8b0/peak',
    'KOBA TOOLS/#222222/#ff8a1f/hex'
  ],
  [
    'LUMEN FUEL/#ffd23f/#17245c/drop',
    'STRATOS/#ffffff/#17245c/wing',
    'HEXAGRID/#d5202f/#ffffff/hex',
    'CHRONEX/#0e1330/#ffd23f/ring'
  ],
  [
    'AETHER/#111418/#2ee6cf/ring',
    'QUANTA/#ffffff/#111418/grid',
    'PETRALUX/#0f766e/#ffffff/drop',
    'HELIOPAY/#dfe4ea/#0f766e/sun'
  ],
  [
    'VERDANT/#eaffd0/#0b5c3b/drop',
    'OAKFORGE/#3b2a1a/#f1d9a7/peak',
    'MINTWAVE/#8ff0c8/#063b2a/wave',
    'SUMMIT SURE/#ffffff/#0b5c3b/peak'
  ],
  [
    'BLUEPEAK/#ffffff/#2454d6/peak',
    'FIZZPOP/#ff5fa8/#ffffff/ring',
    'GRIDWELL/#10204f/#8fd0ff/grid',
    'ASTRABYTE/#14141a/#ff8cc4/star'
  ],
  [
    'VENOM VOLT/#111111/#8ee01f/bolt',
    'GLITCHGG/#7b2ff7/#ffffff/grid',
    'SNAPDASH/#eaff3b/#111111/wing',
    'RIPTIDE/#003b49/#5ff0ff/wave'
  ],
  [
    'FROSTLINE/#17245c/#cfeeff/star',
    'NORDWIND/#ffffff/#17245c/wing',
    'CRYOLAB/#a8dcf5/#10204f/hex',
    'POLARIS PAY/#0a7ea4/#ffffff/star'
  ],
  [
    'SOLARA/#ff7a1a/#ffffff/sun',
    'CASA BREW/#4a2a18/#ffd9a0/drop',
    'DUSKWEAR/#222222/#ffd23f/wave',
    'MARIGOLD/#fff3c4/#b05a00/star'
  ],
  [
    'ONYX LABS/#ffffff/#111114/hex',
    'EMBERLINE/#a5122a/#ffffff/drop',
    'TITANCORE/#55555e/#ffffff/peak',
    'NIGHTOWL/#101018/#ff5468/ring'
  ]
].map(t =>
  t.map(v => {
    const [name, bg, fg, icon] = v.split('/');
    return { name, bg, fg, icon };
  })
);
// invented brands, styled like trackside partner boards: a luxury house as main partner, then the rest
const PARTNERS = [
  ['VELLARD', '#2a1a12', '#f3e3c3', 'serif', 'PARIS'],
  ['CORSARO', '#ffd100', '#111114', 'heavy'],
  ['soluna', '#006c67', '#ffffff', 'round'],
  ['NIMBUS', '#14213d', '#ffffff', 'bold', 'CLOUD'],
  ['SWIFTLINE', '#ff6a13', '#14213d', 'heavy'],
  ['MERIDIAN', '#0b2e6f', '#ffffff', 'serif', 'AIRWAYS'],
  ['NOVARA', '#ffffff', '#111114', 'bold'],
  ['AZURA', '#f4f1ea', '#0d3b66', 'serif', 'CRUISES'],
  ['AUBREY', '#0d0d10', '#ffffff', 'serif', 'GENEVE'],
  ['CRESTCARD', '#1d6fb8', '#ffffff', 'bold'],
  ['aquavela', '#0e8f9e', '#ffffff', 'round'],
  ['UNION CHARTER', '#ffffff', '#0a6e4f', 'bold', 'BANK'],
  ['VELOX', '#111114', '#ffffff', 'heavy'],
  ['CLOUDFORGE', '#eaf4ff', '#1457b8', 'round']
].map(([name, bg, fg, style, sub_]) => ({ name, bg, fg, style, sub: sub_, partner: true }));
const MAIN = PARTNERS[0];
