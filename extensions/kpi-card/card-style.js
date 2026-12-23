/* Ready-made looks for the cards, used by the page and by the Format window.
 *   CardStyle.LOOKS          → [{ id, name, set }], set = the settings a look stands for
 *   CardStyle.current(cfg)   → the id of the look these settings make, '' when they are a mix of one's own
 *   CardStyle.upgrade(saved) → settings saved before 1.14.0, in today's names
 */
(function () {
  'use strict';
  const look = (id, name, cardFill, cardCorners, cardAccent, cardEdge, cardShadow, more) => ({ id, name, set: { cardStyle: 'card', cardFill, cardCorners, cardAccent, cardEdge, cardShadow, ...more } });
  const LOOKS = [
    look('classic', 'Color bar', 'white', 'round', 'top', 'line', 'none'),
    look('clean', 'Clean', 'white', 'round', 'none', 'line', 'none'),
    look('floating', 'Floating', 'white', 'extra', 'none', 'none', 'strong'),
    look('side', 'Side bar', 'white', 'soft', 'left', 'line', 'soft'),
    look('tinted', 'Tinted', 'tint', 'extra', 'none', 'none', 'none'),
    look('outline', 'Outline', 'white', 'round', 'none', 'color', 'none'),
    look('glass', 'Glass', 'glass', 'extra', 'none', 'light', 'soft', { glassLevel: '55' }),
    { id: 'plain', name: 'No box', set: { cardStyle: 'plain' } }
  ];
  function current (cfg) {
    if (cfg.cardStyle === 'plain') return 'plain';
    const hit = LOOKS.find((l) => Object.entries(l.set).every(([k, v]) => k === 'glassLevel' || cfg[k] === v));
    return hit ? hit.id : '';
  }
  function upgrade (saved) {
    const s = { ...saved };
    if (s.cardTopBar !== undefined) { if (s.cardAccent === undefined) s.cardAccent = s.cardTopBar ? 'top' : 'none'; delete s.cardTopBar; }
    if (s.cardBorder !== undefined) { if (s.cardEdge === undefined) s.cardEdge = s.cardBorder ? 'line' : 'none'; delete s.cardBorder; }
    return s;
  }
  window.CardStyle = { LOOKS, current, upgrade };
})();
