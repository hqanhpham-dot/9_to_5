import type { CharacterId, EndingId, Mood } from '../types';
import { portraitUrl } from './portraits';

const N = '#23304a';
const img = (id: CharacterId, mood: Mood, x: number, y: number, w = 150) => {
  const url = portraitUrl(id, mood);
  return url ? `<image href="${url}" x="${x}" y="${y}" width="${w}" height="${(w * 4) / 3}"/>` : '';
};
const confetti = (n: number) => Array.from({ length: n }, (_, i) => `<rect x="${(i * 97) % 760 + 20}" y="${(i * 53) % 140 + 10}" width="10" height="16" rx="2" fill="${['#ff7a6b', '#f5c95c', '#8ed9b8', '#5a9bd4'][i % 4]}" transform="rotate(${(i * 37) % 90} ${(i * 97) % 760 + 25} ${(i * 53) % 140 + 18})"/>`).join('');

/** Original vector illustrations for each ending. */
export function endingSvg(id: EndingId): string {
  const floor = (wall: string, fl: string) => `<rect width="800" height="350" fill="${wall}"/><rect y="250" width="800" height="100" fill="${fl}"/><rect y="244" width="800" height="8" fill="${N}" opacity="0.15"/>`;
  let body = '';
  switch (id) {
    case 'employee_of_month':
      body = floor('#fff4e2', '#cfe3f0') + confetti(26) +
        `<rect x="470" y="40" width="200" height="170" rx="10" fill="#f5c95c" stroke="${N}" stroke-width="6"/><clipPath id="eotm-photo"><rect x="490" y="60" width="160" height="110"/></clipPath><rect x="490" y="60" width="160" height="110" fill="#8ec5e8"/><g clip-path="url(#eotm-photo)">${img('player', 'happy', 515, 52, 110)}</g><rect x="490" y="60" width="160" height="110" fill="none" stroke="${N}" stroke-width="4"/><text x="570" y="196" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="15" textLength="176" lengthAdjust="spacingAndGlyphs" fill="${N}">EMPLOYEE OF THE MONTH</text>` +
        img('player', 'happy', 200, 110, 165) + `<path d="M120 250 l20-60 h40 l20 60z" fill="#f5c95c" stroke="${N}" stroke-width="5"/>`;
      break;
    case 'finance_jail':
      body = floor('#eedcbf', '#d9a66e') + img('player', 'sad', 320, 100, 165) +
        Array.from({ length: 9 }, (_, i) => `<rect x="${250 + i * 38}" y="60" width="14" height="210" fill="#c08850" stroke="${N}" stroke-width="4"/>`).join('') +
        `<rect x="240" y="50" width="330" height="22" fill="#c08850" stroke="${N}" stroke-width="4"/><rect x="290" y="12" width="230" height="40" rx="6" fill="#fff" stroke="${N}" stroke-width="4"/><text x="405" y="40" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="22" fill="#e05a4c">FINANCE JAIL</text>` +
        img('mei', 'neutral', 620, 120, 130) + `<ellipse cx="620" cy="285" rx="30" ry="10" fill="#ff7a6b" stroke="${N}" stroke-width="4"/>`;
      break;
    case 'fired_monday':
      body = floor('#fbe7b0', '#f3dfc0') + img('player', 'sad', 230, 100, 160) + img('sunny', 'neutral', 470, 100, 160) +
        `<rect x="120" y="225" width="100" height="60" fill="#d9a66e" stroke="${N}" stroke-width="5"/><ellipse cx="170" cy="200" rx="30" ry="30" fill="#6cbf6a" stroke="${N}" stroke-width="4"/><rect x="660" y="220" width="50" height="40" rx="6" fill="#ff7a6b" stroke="${N}" stroke-width="4"/><ellipse cx="685" cy="214" rx="28" ry="14" fill="#fff" stroke="${N}" stroke-width="4"/><circle cx="685" cy="200" r="6" fill="#e05a4c"/>`;
      break;
    case 'corporate_slave':
      body = floor('#3a4a6b', '#23304a') + `<rect x="80" y="40" width="200" height="140" fill="#0f1530" stroke="#fff4e2" stroke-width="6"/><circle cx="220" cy="90" r="26" fill="#f5c95c"/><circle cx="234" cy="82" r="22" fill="#0f1530"/>` +
        `<rect x="520" y="30" width="80" height="80" rx="40" fill="#fff" stroke="${N}" stroke-width="5"/><path d="M560 70 V44 M560 70 l20 8" stroke="${N}" stroke-width="5" stroke-linecap="round"/><text x="560" y="135" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="24" fill="#fff4e2">8:40 PM</text>` +
        img('player', 'tired', 330, 100, 165) + Array.from({ length: 6 }, (_, i) => `<rect x="${600 + (i % 2) * 6}" y="${250 - i * 22}" width="110" height="22" fill="#fff" stroke="${N}" stroke-width="3"/>`).join('');
      break;
    case 'professional_napper':
      body = floor('#cdeedd', '#fff4e2') + `<rect x="160" y="170" width="480" height="110" rx="30" fill="#4fb48c" stroke="${N}" stroke-width="6"/><rect x="190" y="150" width="420" height="60" rx="24" fill="#8ed9b8" stroke="${N}" stroke-width="5"/>` +
        img('player', 'tired', 330, 60, 150) + `<text x="520" y="80" font-family="Baloo 2" font-weight="800" font-size="56" fill="${N}">z</text><text x="560" y="50" font-family="Baloo 2" font-weight="800" font-size="40" fill="${N}">z</text><text x="590" y="28" font-family="Baloo 2" font-weight="800" font-size="28" fill="${N}">z</text>`;
      break;
    case 'ceo_favorite':
      body = floor('#c9ced8', '#8ed9b8') + `<ellipse cx="400" cy="300" rx="300" ry="40" fill="#6cbf6a"/><circle cx="620" cy="300" r="10" fill="${N}"/><line x1="620" y1="300" x2="620" y2="200" stroke="${N}" stroke-width="5"/><path d="M620 200 l50 15 -50 15z" fill="#ff7a6b" stroke="${N}" stroke-width="4"/>` +
        img('whitlock', 'happy', 150, 90, 160) + img('player', 'happy', 360, 100, 160);
      break;
    case 'startup_millionaire':
      body = floor('#8ec5e8', '#fff4e2') + Array.from({ length: 14 }, (_, i) => `<rect x="${(i * 61) % 760 + 10}" y="${(i * 41) % 170 + 10}" width="44" height="22" rx="3" fill="#8ed9b8" stroke="${N}" stroke-width="3" transform="rotate(${(i * 29) % 60 - 30} ${(i * 61) % 760 + 30} ${(i * 41) % 170 + 20})"/>`).join('') +
        img('player', 'happy', 300, 100, 165) + `<rect x="520" y="200" width="160" height="70" rx="8" fill="${N}"/><rect x="532" y="208" width="136" height="50" fill="#5a9bd4"/><text x="600" y="240" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="16" fill="#fff">COULD BE AN EMAIL</text>`;
      break;
    case 'eternal_intern':
      body = floor('#d8f0c6', '#cfe3f0') + img('player', 'neutral', 300, 90, 170) +
        `<rect x="540" y="80" width="150" height="190" rx="12" fill="#fff" stroke="${N}" stroke-width="6"/><rect x="540" y="80" width="150" height="40" rx="12" fill="#ff7a6b" stroke="${N}" stroke-width="6"/><rect x="540" y="130" width="150" height="12" fill="#f5c95c"/><rect x="540" y="150" width="150" height="12" fill="#f5c95c"/><text x="615" y="215" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="22" fill="${N}">SENIOR</text><text x="615" y="245" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="22" fill="${N}">INTERN</text>`;
      break;
    case 'resignation':
      body = `<rect width="800" height="350" fill="#ffb38a"/><circle cx="600" cy="230" r="90" fill="#f5c95c"/><rect y="250" width="800" height="100" fill="#e0a93a"/>` + img('player', 'happy', 300, 100, 165) +
        `<rect x="120" y="150" width="90" height="110" fill="#fff" stroke="${N}" stroke-width="5" transform="rotate(-8 165 205)"/><line x1="135" y1="180" x2="195" y2="172" stroke="${N}" stroke-width="3"/><line x1="138" y1="200" x2="190" y2="193" stroke="${N}" stroke-width="3"/>`;
      break;
    case 'corporate_villain':
      body = `<rect width="800" height="350" fill="#3a2a4f"/><ellipse cx="400" cy="300" rx="190" ry="40" fill="#b06bd6" opacity="0.5"/><polygon points="300,0 500,0 560,300 240,300" fill="#fff" opacity="0.12"/>` + img('player', 'angry', 310, 100, 170) +
        `<path d="M350 92 l20-30 20 22 20-28 20 28 20-22 20 30z" fill="#f5c95c" stroke="${N}" stroke-width="4"/><rect x="620" y="220" width="40" height="40" fill="#f5c95c" stroke="${N}" stroke-width="4"/><ellipse cx="640" cy="205" rx="26" ry="22" fill="#6cbf6a" stroke="${N}" stroke-width="4"/>`;
      break;
    case 'healthy_boundaries':
      body = `<rect width="800" height="350" fill="#ffd9cf"/><circle cx="170" cy="120" r="70" fill="#f5c95c"/><rect y="250" width="800" height="100" fill="#8ed9b8"/>` +
        `<polygon points="560,110 660,40 760,110" fill="#ff7a6b" stroke="${N}" stroke-width="5"/><rect x="580" y="110" width="160" height="140" fill="#fff4e2" stroke="${N}" stroke-width="5"/><rect x="640" y="180" width="40" height="70" fill="#a9744f" stroke="${N}" stroke-width="4"/>` + img('player', 'happy', 320, 100, 165) +
        `<text x="170" y="300" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="30" fill="${N}">5:00 PM</text>`;
      break;
    case 'circle_back':
      body = floor('#e2f0fb', '#cfe3f0') + `<circle cx="400" cy="175" r="140" fill="none" stroke="#5a9bd4" stroke-width="14" stroke-dasharray="40 20"/><path d="M528 120 l22 -8 -2 24z" fill="#5a9bd4"/>` + img('player', 'happy', 320, 90, 160) +
        `<text x="120" y="90" font-family="Baloo 2" font-weight="800" font-size="34" fill="${N}">Q+1</text><text x="620" y="280" font-family="Baloo 2" font-weight="800" font-size="34" fill="${N}">Q+2</text>`;
      break;
  }
  return `<svg viewBox="0 0 800 350" xmlns="http://www.w3.org/2000/svg" role="img">${body}</svg>`;
}
