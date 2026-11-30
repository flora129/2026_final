(() => {
  'use strict';

  const appearance = window.PickMeCharacter;
  const preview = document.getElementById('homeCharacterPreview');
  const avatars = [...document.querySelectorAll('.account-avatar-character')];

  if (!appearance) {
    throw new Error('Character appearance helpers are not loaded.');
  }

  function makeLayer(fileName) {
    const image = document.createElement('img');
    image.src = `images/character/${encodeURIComponent(fileName)}`;
    image.alt = '';
    image.draggable = false;
    image.setAttribute('aria-hidden', 'true');
    image.addEventListener('error', () => {
      console.error(`Homepage character layer failed to load: ${fileName}`);
    }, { once: true });
    return image;
  }

  function readState() {
    try {
      const saved = localStorage.getItem(appearance.storageKey());
      return saved
        ? appearance.normalizeState(JSON.parse(saved))
        : { ...appearance.defaults };
    } catch (error) {
      console.error('Unable to load the saved homepage character.', error);
      return { ...appearance.defaults };
    }
  }

  function render() {
    const layers = appearance.getLayers(readState());
    [preview, ...avatars].filter(Boolean).forEach((container) => {
      container.replaceChildren(...layers.map(makeLayer));
    });
  }

  render();
  window.addEventListener('storage', (event) => {
    if (
      event.key === null ||
      event.key === 'pickme_session' ||
      event.key?.startsWith('pickme_character_customization:')
    ) {
      render();
    }
  });
  window.addEventListener('pageshow', render);
})();
