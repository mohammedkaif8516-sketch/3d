// Procedural SVG icon generator for Wands, Herbs/Ingredients & Potion Flasks
// Uses flat + translucent layered vectors (no shared SVG defs IDs) for safe reuse.

function wrapSvg(inner, size = 28, cls = '') {
  const c = cls ? ' class="' + cls + '"' : '';
  return (
    '<svg' + c + ' width="' + size + '" height="' + size +
    '" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    inner +
    '</svg>'
  );
}

const WAND_SVGS = {
  embertwig:
    '<path d="M5 27 L11 21 L14 17 L19 13" stroke="#5b3422" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M5 27 L9.5 22.5" stroke="#2d1a11" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M12.5 19.5 L15.5 16.5" stroke="#c99345" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M18 14 C18 10 20 8 22 7 M19 13 C23 13 25 11 26 9" stroke="#6d3c26" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M23.5 4.2 C26.8 7.5 27.6 10.6 25.2 13 C22.8 15.2 19.5 14.3 19.5 11 C19.5 8.2 21.8 6.4 23.5 4.2 Z" fill="#ff6b2b"/>' +
    '<path d="M23.4 7.2 C25.1 9 25.4 10.8 24.1 12 C22.9 13.1 21.3 12.6 21.3 11 C21.3 9.4 22.5 8.3 23.4 7.2 Z" fill="#ffe184"/>' +
    '<circle cx="17" cy="7.5" r="1.1" fill="#ffad5c"/>' +
    '<circle cx="27.5" cy="14.5" r="1" fill="#ffd166"/>',

  glacier_spire:
    '<path d="M5 27 L18.5 13.5" stroke="#45617a" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M5.2 26.8 L9.5 22.5" stroke="#24374a" stroke-width="3.8" stroke-linecap="round"/>' +
    '<path d="M14.5 11.5 L20.5 17.5" stroke="#9be7ff" stroke-width="2.2" stroke-linecap="round"/>' +
    '<polygon points="27.8,4.2 22.5,14.8 17.2,9.5" fill="#67d8ff"/>' +
    '<polygon points="27.8,4.2 20.4,11.6 17.2,9.5" fill="#d9f7ff"/>' +
    '<polygon points="24,13.2 26.8,14.4 22.4,16.2" fill="#9be7ff"/>' +
    '<circle cx="19.5" cy="6.2" r="1" fill="#ffffff" opacity="0.85"/>',

  stormcaller:
    '<path d="M5 27 L18.5 13.5" stroke="#36324d" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M9.5 22.5 L11.5 20.5 M12.5 19.5 L14.5 17.5 M15.5 16.5 L17.5 14.5" stroke="#d99b52" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M17.5 14.5 L19.5 7.5 L23.5 6.5 M17.5 14.5 L24.5 12.5 L25.5 8.5" stroke="#9d8ec7" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="23.5" cy="8.5" r="3.4" fill="#b784ff"/>' +
    '<circle cx="23.5" cy="8.5" r="1.7" fill="#ffffff"/>' +
    '<path d="M16 7 L18.5 5.5 L17.5 8.5 L20 7" stroke="#f0d9ff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>',

  briarheart:
    '<path d="M5 27 C9 23 11 22 14 18 C16.5 15 18 14.5 20 12" stroke="#4e5f36" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M8 24 C10 21 13 21 15 17 C16.5 14 19 14 20 12" stroke="#45c46a" stroke-width="1.5" stroke-linecap="round"/>' +
    '<ellipse cx="14.2" cy="14.5" rx="2.6" ry="1.3" transform="rotate(-40 14.2 14.5)" fill="#56d67a"/>' +
    '<ellipse cx="18.2" cy="17.8" rx="2.5" ry="1.2" transform="rotate(25 18.2 17.8)" fill="#3ea85c"/>' +
    '<circle cx="23.5" cy="8.5" r="4.2" fill="#56d67a" opacity="0.35"/>' +
    '<path d="M23.5 4.6 C25.2 6.8 25.5 9.2 23.5 11.4 C21.5 9.2 21.8 6.8 23.5 4.6 Z" fill="#82f29c"/>' +
    '<path d="M27.4 8.5 C25.2 10.2 22.8 10.5 20.6 8.5 C22.8 6.5 25.2 6.8 27.4 8.5 Z" fill="#d4ff9e"/>' +
    '<circle cx="23.5" cy="8.5" r="1.6" fill="#fff7b8"/>',

  umbral_needle:
    '<path d="M5 27 L19.5 12.5" stroke="#251d38" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M5.5 26.5 L19 13" stroke="#63459e" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M14.2 11.8 C16.8 13.8 18.2 15.2 20.2 17.8" stroke="#9d86c9" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="23.5" cy="8.5" r="4.8" stroke="#22d3ee" stroke-width="1.3" opacity="0.8"/>' +
    '<polygon points="27.2,4.8 24.4,11.2 20.8,7.6" fill="#8b5cf6"/>' +
    '<polygon points="27.2,4.8 23.2,8.8 20.8,7.6" fill="#c4b5fd"/>',

  dawnweaver:
    '<path d="M5 27 L18.5 13.5" stroke="#b89b6a" stroke-width="3.1" stroke-linecap="round"/>' +
    '<path d="M5 27 L9.2 22.8" stroke="#755a34" stroke-width="3.8" stroke-linecap="round"/>' +
    '<circle cx="23.2" cy="8.8" r="5.2" stroke="#f0be63" stroke-width="1.6"/>' +
    '<polygon points="23.2,4.2 24.4,7.6 27.8,8.8 24.4,10 23.2,13.4 22,10 18.6,8.8 22,7.6" fill="#ffe082"/>' +
    '<circle cx="23.2" cy="8.8" r="1.6" fill="#ffffff"/>' +
    '<path d="M15 12.2 L19.8 17" stroke="#f0be63" stroke-width="2.1" stroke-linecap="round"/>'
};

const INGREDIENT_SVGS = {
  sunleaf:
    '<path d="M16 28 C16 22 16 19 16 15" stroke="#3c8a4b" stroke-width="2.4" stroke-linecap="round"/>' +
    '<ellipse cx="11.5" cy="23.5" rx="4.2" ry="2" transform="rotate(-25 11.5 23.5)" fill="#4db863"/>' +
    '<ellipse cx="20.5" cy="23.5" rx="4.2" ry="2" transform="rotate(25 20.5 23.5)" fill="#3ea855"/>' +
    '<ellipse cx="16" cy="7.5" rx="2.4" ry="4.3" fill="#f7c948"/>' +
    '<ellipse cx="16" cy="18.5" rx="2.4" ry="4.3" fill="#e6a825"/>' +
    '<ellipse cx="10.5" cy="10.3" rx="2.4" ry="4.2" transform="rotate(-55 10.5 10.3)" fill="#ffd866"/>' +
    '<ellipse cx="21.5" cy="10.3" rx="2.4" ry="4.2" transform="rotate(55 21.5 10.3)" fill="#ffd866"/>' +
    '<ellipse cx="10.5" cy="15.8" rx="2.3" ry="4" transform="rotate(-120 10.5 15.8)" fill="#f0b429"/>' +
    '<ellipse cx="21.5" cy="15.8" rx="2.3" ry="4" transform="rotate(120 21.5 15.8)" fill="#f0b429"/>' +
    '<circle cx="16" cy="13" r="3.4" fill="#d96b1f"/>' +
    '<circle cx="15.2" cy="12.2" r="1.2" fill="#fff0a8"/>',

  dew_moss:
    '<ellipse cx="16" cy="23.5" rx="11.5" ry="4.8" fill="#236b3e"/>' +
    '<circle cx="10.5" cy="20.5" r="5" fill="#329c59"/>' +
    '<circle cx="16.5" cy="18.5" r="5.8" fill="#46c272"/>' +
    '<circle cx="22" cy="20.8" r="4.5" fill="#2f8f52"/>' +
    '<path d="M12 15 C11 11 13.5 9.5 14.5 12" stroke="#74f09d" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M20 16 C21.5 12.5 19.5 10.5 18 12.5" stroke="#74f09d" stroke-width="1.6" stroke-linecap="round"/>' +
    '<circle cx="11" cy="18.5" r="2.2" fill="#8fffe0"/>' +
    '<circle cx="17.2" cy="15.8" r="2.5" fill="#b3fff0"/>' +
    '<circle cx="21.5" cy="19.5" r="1.8" fill="#8fffe0"/>' +
    '<circle cx="16.6" cy="15" r="0.8" fill="#ffffff"/>',

  frost_crystal:
    '<polygon points="16,4 20.5,14 19,26 13,26 11.5,14" fill="#52c7f5"/>' +
    '<polygon points="16,4 16,26 13,26 11.5,14" fill="#b8f0ff"/>' +
    '<polygon points="9.2,11 13.2,17.5 12.2,26 7.8,26 6.2,18" fill="#3daee0"/>' +
    '<polygon points="22.8,10 25.8,17.5 24.2,26 19.8,26 19.2,17" fill="#7be0ff"/>' +
    '<path d="M7 26.5 L25 26.5" stroke="#d9f7ff" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="15" cy="9.5" r="1.1" fill="#ffffff"/>',

  cinder_ash:
    '<path d="M4.5 25.5 L10 14.5 L16 11 L22.5 15 L27.5 25.5 Z" fill="#3a2f33"/>' +
    '<path d="M8.5 25.5 L13.5 16.5 L16 14 L19 17 L23.5 25.5 Z" fill="#523c3a"/>' +
    '<path d="M12.5 24 L15.8 16.5 L18.5 21 L21 24.5" stroke="#ff6b2b" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="15.8" cy="18.5" r="2.4" fill="#ff9f38"/>' +
    '<circle cx="12" cy="10" r="1.3" fill="#ff6b2b"/>' +
    '<circle cx="18.5" cy="8" r="1.5" fill="#ffd166"/>' +
    '<circle cx="22.5" cy="11.5" r="1.1" fill="#ff7b39"/>',

  abyss_pearl:
    '<path d="M5 17.5 C6 10.5 11 7 16 7 C21 7 26 10.5 27 17.5 L16 20 Z" fill="#2c7a7b"/>' +
    '<path d="M9 17.5 L11 9 M16 18 L16 7.5 M23 17.5 L21 9" stroke="#4fd1c5" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M5.5 18.5 C7.5 24.8 12 26.5 16 26.5 C20 26.5 24.5 24.8 26.5 18.5 Z" fill="#1f5c61"/>' +
    '<circle cx="16" cy="18.2" r="5.2" fill="#d9fffb"/>' +
    '<circle cx="16" cy="18.2" r="4.2" fill="#9bf2ea" opacity="0.45"/>' +
    '<circle cx="14.2" cy="16.4" r="1.6" fill="#ffffff"/>',

  storm_feather:
    '<path d="M8 26.5 C10 18.5 15.5 10.5 25.5 5.5 C24.5 13 20.5 19.5 12.5 23.5 Z" fill="#9d6bff"/>' +
    '<path d="M12.5 23.5 C16.5 16.5 20.5 10.5 25.5 5.5 C21 8.5 16.5 12 11.5 18.5 Z" fill="#d4b8ff" opacity="0.75"/>' +
    '<path d="M6.5 27.5 C11.5 21.5 17.5 14 25.2 5.8" stroke="#f5d08a" stroke-width="1.9" stroke-linecap="round"/>' +
    '<path d="M19 10 L21.5 11.5 M14.5 15 L17.5 16.5" stroke="#241a38" stroke-width="1.2" stroke-linecap="round"/>' +
    '<circle cx="11" cy="10" r="1.1" fill="#e9d5ff"/>' +
    '<circle cx="24" cy="18" r="1.1" fill="#ffe082"/>'
};

const POTION_SVGS = {
  health_elixir:
    '<rect x="13" y="4" width="6" height="3.2" rx="1" fill="#b8844c"/>' +
    '<rect x="12" y="7" width="8" height="2.4" rx="1.2" fill="#d6d0e6" opacity="0.85"/>' +
    '<path d="M13.2 9.4 L13.2 12.4 C9 13.8 6.8 17.2 6.8 20.8 C6.8 25.3 10.7 28 16 28 C21.3 28 25.2 25.3 25.2 20.8 C25.2 17.2 23 13.8 18.8 12.4 L18.8 9.4 Z" fill="rgba(225,220,250,0.18)" stroke="#d9d1f0" stroke-width="1.5"/>' +
    '<path d="M8.6 19.2 C11 18.4 21 18.4 23.4 19.2 C23.9 23.8 20.4 26.4 16 26.4 C11.6 26.4 8.1 23.8 8.6 19.2 Z" fill="#e6495c"/>' +
    '<path d="M9.6 19.4 C12 18.7 20 18.7 22.4 19.4 C21.8 20.8 10.2 20.8 9.6 19.4 Z" fill="#ff8fa0"/>' +
    '<path d="M10.4 17.2 C9.6 19.5 9.8 22.2 11.4 23.8" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>' +
    '<circle cx="18.2" cy="23.2" r="1.1" fill="#ffb8c2"/>',

  mana_tonic:
    '<rect x="13.2" y="3.8" width="5.6" height="3.2" rx="1" fill="#b8844c"/>' +
    '<rect x="12.2" y="6.8" width="7.6" height="2.2" rx="1.1" fill="#c7e4ff" opacity="0.9"/>' +
    '<path d="M13.6 9 L13.6 12.2 L7.8 21.8 C7 24.8 10.2 28 16 28 C21.8 28 25 24.8 24.2 21.8 L18.4 12.2 L18.4 9 Z" fill="rgba(180,220,255,0.18)" stroke="#cfe6ff" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M10.2 18.4 L21.8 18.4 L22.8 22.2 C23.2 24.6 20.2 26.4 16 26.4 C11.8 26.4 8.8 24.6 9.2 22.2 Z" fill="#3a86e8"/>' +
    '<ellipse cx="16" cy="18.4" rx="5.8" ry="1.2" fill="#8fd0ff"/>' +
    '<path d="M12.2 16.5 L10.2 21.2" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>' +
    '<circle cx="17.8" cy="23.2" r="1.2" fill="#b8e4ff"/>',

  quicksilver_brew:
    '<rect x="13" y="4" width="6" height="3" rx="1" fill="#b8844c"/>' +
    '<path d="M10 15.5 L5 13 L7.8 18.2 M22 15.5 L27 13 L24.2 18.2" stroke="#c8f7de" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M13.4 7 L13.4 11.8 C10 13 8.8 17.5 9.2 22 C9.6 26 12.2 28 16 28 C19.8 28 22.4 26 22.8 22 C23.2 17.5 22 13 18.6 11.8 L18.6 7 Z" fill="rgba(180,255,220,0.16)" stroke="#c8f5df" stroke-width="1.5"/>' +
    '<path d="M10.6 18.5 C12.5 17.6 19.5 17.6 21.4 18.5 L21.2 22.4 C20.8 25.1 18.8 26.4 16 26.4 C13.2 26.4 11.2 25.1 10.8 22.4 Z" fill="#46c281"/>' +
    '<path d="M11.6 18.8 C13.8 18.2 18.2 18.2 20.4 18.8" stroke="#b3ffda" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M12 16.5 L11.8 22" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>',

  aegis_phial:
    '<rect x="13" y="4" width="6" height="3" rx="1" fill="#b8844c"/>' +
    '<rect x="12" y="7" width="8" height="2.2" rx="1" fill="#f5d996"/>' +
    '<polygon points="13.5,9.2 18.5,9.2 18.5,12 24.5,15.5 22.5,24.5 16,28 9.5,24.5 7.5,15.5 13.5,12" fill="rgba(255,230,150,0.16)" stroke="#f5d996" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<polygon points="9.4,17.8 22.6,17.8 21.2,23.6 16,26.3 10.8,23.6" fill="#e6ab3c"/>' +
    '<polygon points="10.2,17.8 21.8,17.8 20.2,19.4 11.8,19.4" fill="#fff0a6"/>' +
    '<path d="M16 18.8 L16 24.5 M13.4 21.2 L18.6 21.2" stroke="#fff7cf" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>',

  fury_tincture:
    '<rect x="13" y="4" width="6" height="3.2" rx="1" fill="#8f5c34"/>' +
    '<path d="M11.5 11 C8.5 10.5 6.8 12.5 7.5 15.2 M20.5 11 C23.5 10.5 25.2 12.5 24.5 15.2" stroke="#ffad73" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M13.2 7.2 L13.2 12 C8.8 13.5 6.5 17 7.2 21.8 C7.8 25.8 11 28 16 28 C21 28 24.2 25.8 24.8 21.8 C25.5 17 23.2 13.5 18.8 12 L18.8 7.2 Z" fill="rgba(255,150,90,0.16)" stroke="#ffd0b0" stroke-width="1.5"/>' +
    '<path d="M8.8 18.6 C11.5 17.5 20.5 17.5 23.2 18.6 L23.3 21.8 C22.8 24.8 20 26.4 16 26.4 C12 26.4 9.2 24.8 8.7 21.8 Z" fill="#ff5e24"/>' +
    '<path d="M10.2 18.8 C12.5 18.1 19.5 18.1 21.8 18.8" stroke="#ffd478" stroke-width="1.7" stroke-linecap="round"/>' +
    '<circle cx="14" cy="22.8" r="1.2" fill="#ffe184"/>' +
    '<circle cx="18.6" cy="21.4" r="0.9" fill="#ffe184"/>'
};

export function getWandIconSvg(wandId, size = 28) {
  return wrapSvg(WAND_SVGS[wandId] || WAND_SVGS.embertwig, size, 'svg-icon wand-svg');
}

export function getIngredientIconSvg(ingredientId, size = 20) {
  return wrapSvg(INGREDIENT_SVGS[ingredientId] || INGREDIENT_SVGS.sunleaf, size, 'svg-icon ing-svg');
}

export function getPotionIconSvg(potionId, size = 26) {
  return wrapSvg(POTION_SVGS[potionId] || POTION_SVGS.health_elixir, size, 'svg-icon potion-svg');
}
