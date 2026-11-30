(() => {
  'use strict';

  const defaults = Object.freeze({
    expression: 1,
    hair: 1,
    accessory: 0,
    top: 1,
    bottom: 1,
    shoes: 1
  });
  const choices = Object.freeze({
    expression: Object.freeze([1, 2, 3, 4]),
    hair: Object.freeze([1, 2, 3, 4]),
    accessory: Object.freeze([0, 1, 2, 3, 4]),
    top: Object.freeze([1, 2, 3, 4]),
    bottom: Object.freeze([1, 2]),
    shoes: Object.freeze([0, 1])
  });
  const numerals = ['一', '二', '三', '四'];
  const numeral = (value) => numerals[value - 1];

  function storageKey() {
    const account = window.Auth?.user()?.email?.toLowerCase() || 'guest';
    return `pickme_character_customization:${account}`;
  }

  function normalizeState(value) {
    const source = value && typeof value === 'object' ? value : {};
    const select = (key) => {
      const number = Number(source[key]);
      return choices[key].includes(number) ? number : defaults[key];
    };
    return {
      expression: select('expression'),
      hair: select('hair'),
      accessory: select('accessory'),
      top: select('top'),
      bottom: select('bottom'),
      shoes: select('shoes')
    };
  }

  function getLayers(state) {
    const layers = [];
    if (state.hair === 1 || state.hair === 4) {
      layers.push('一、四後髮.PNG');
    }
    layers.push(
      '皮膚底色.PNG',
      '腮紅、皮膚陰影.PNG',
      '人物輪廓.PNG'
    );
    if (state.top <= 2) {
      layers.push(`下衣色${numeral(state.bottom)}.PNG`);
      layers.push(`下衣${numeral(state.bottom)}.PNG`);
    }
    layers.push(`上衣色${numeral(state.top)}.PNG`, `上衣${numeral(state.top)}.PNG`);
    if (state.shoes) {
      layers.push('鞋子色.PNG', '鞋子.PNG');
    }
    layers.push(
      `髮色${numeral(state.hair)}.PNG`,
      '頭髮陰影.PNG',
      `髮型${numeral(state.hair)}.PNG`
    );
    if (state.accessory > 0) {
      if (state.accessory <= 3) {
        layers.push(`配飾色${numeral(state.accessory)}.PNG`);
      }
      layers.push(`配飾${numeral(state.accessory)}.PNG`);
    }
    layers.push(
      `表情色${numeral(state.expression)}.PNG`,
      `表情${numeral(state.expression)}.PNG`
    );
    return layers;
  }

  window.PickMeCharacter = Object.freeze({
    defaults,
    choices,
    storageKey,
    normalizeState,
    getLayers
  });
})();
