(() => {
  'use strict';
  const DATA = window.PickMeTopicData;
  const regions = DATA.regions;
  const allCities = Object.values(regions).flat();
  const foods = DATA.foods;
  const credits = window.TOPIC_IMAGE_CREDITS || {};
  const regionOptions = document.querySelector('#regionOptions');
  const citySelect = document.querySelector('#citySelect');
  const filterHint = document.querySelector('#filterHint');
  const foodSection = document.querySelector('#food-guide');
  const attractionSection = document.querySelector('#attraction-guide');
  const foodGrid = document.querySelector('#foodGrid');
  const attractionGrid = document.querySelector('#attractionGrid');
  const foodTitle = document.querySelector('#foodTitle');
  const attractionTitle = document.querySelector('#attractionTitle');
  const savedLocation = window.PickMeTravelLocation.getPreference();
  let selectedRegion = savedLocation?.region || '';
  let selectedCity = savedLocation?.city || '';

  function addImageCredit(container, group, index) {
    const credit = credits[group]?.[index];
    if (!credit) return;
    const link = document.createElement('a');
    link.className = 'image-credit';
    link.href = credit.sourceUrl;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = credit.creditText || `圖片：${credit.author} · ${credit.license}`;
    link.setAttribute('aria-label', credit.ariaLabel || `圖片來源：${credit.author}，${credit.license}，開啟維基共享資源`);
    container.appendChild(link);
  }

  function addAttractionCredit(container, credit) {
    if (!credit?.sourceUrl) return null;
    const link = document.createElement('a');
    link.className = 'image-credit';
    link.href = credit.sourceUrl;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = credit.creditText
      || `圖片：${credit.author || 'Wikimedia Commons'}${credit.license ? ` · ${credit.license}` : ''}`;
    link.setAttribute('aria-label', credit.ariaLabel || `圖片來源：${link.textContent}，開啟圖片來源`);
    container.appendChild(link);
    return link;
  }

  function attractionPlaceholder(name, label = '景點') {
    return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="#ead8bd"/><text x="50%" y="48%" text-anchor="middle" font-size="34" fill="#80634e">${name.replace(/[<>&]/g, '')}</text><text x="50%" y="58%" text-anchor="middle" font-size="20" fill="#80634e">Pickool ${label}</text></svg>`
    );
  }

  function normalizeCityName(name) {
    return String(name || '').replace(/臺/g, '臺').trim();
  }

  function mapsSearch(query) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  function renderRegions() {
    regionOptions.innerHTML = '';
    Object.keys(regions).forEach(region => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'region-btn' + (selectedRegion === region ? ' active' : '');
      button.textContent = region;
      button.setAttribute('aria-pressed', String(selectedRegion === region));
      button.addEventListener('click', () => {
        selectedRegion = region;
        selectedCity = '';
        renderRegions();
        renderCityOptions();
        hideContent();
        filterHint.textContent = `已選擇${region}，請再選擇縣市。`;
      });
      regionOptions.appendChild(button);
    });
  }

  function renderCityOptions() {
    citySelect.innerHTML = '<option value="">請選擇縣市</option>';
    citySelect.disabled = !selectedRegion;
    (selectedRegion ? regions[selectedRegion] : []).forEach(city => {
      const option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      citySelect.appendChild(option);
    });
    citySelect.value = selectedCity;
  }

  function hideContent() {
    foodSection.hidden = true;
    attractionSection.hidden = true;
    foodGrid.innerHTML = '';
    attractionGrid.innerHTML = '';
  }

  function createFoodCard(food, index, city) {
    const article = document.createElement('article');
    article.className = 'food-card';
    const button = document.createElement('button');
    button.className = 'food-flip';
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', `${food.name}，點擊查看${city}推薦店家搜尋`);
    const inner = document.createElement('span');
    inner.className = 'food-flip-inner';
    const front = document.createElement('span');
    front.className = 'food-face food-front';
    const image = document.createElement('img');
    image.src = food.image;
    image.alt = '';
    image.loading = 'eager';
    const name = document.createElement('span');
    name.className = 'food-name';
    name.textContent = food.name;
    front.append(image, name);

    const back = document.createElement('span');
    back.className = 'food-face food-back';
    const number = document.createElement('span');
    number.className = 'food-back-number';
    number.textContent = `NO. ${String(index + 1).padStart(2, '0')}`;
    const backTitle = document.createElement('span');
    backTitle.className = 'food-back-title';
    backTitle.textContent = `${food.name}｜${city}推薦`;
    const shopList = document.createElement('span');
    shopList.className = 'food-shops';

    if (food.shops?.length) {
      food.shops.forEach(shop => {
        const item = document.createElement('span');
        item.className = 'food-shop';
        item.textContent = shop;
        shopList.appendChild(item);
      });
    } else {
      const item = document.createElement('span');
      item.className = 'food-shop';
      const link = document.createElement('a');
      link.href = mapsSearch(`${city} ${food.name} 推薦店家`);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = `在 Google 地圖搜尋「${city} ${food.name}」`;
      const note = document.createElement('small');
      note.textContent = '開啟地圖查看該縣市店家、地址與最新營業資訊';
      item.append(link, note);
      shopList.appendChild(item);
    }

    back.append(number, backTitle, shopList);
    const foodImageIndex = credits.foods
      ? credits.foods.findIndex(credit => credit.file === food.image)
      : -1;
    if (foodImageIndex >= 0) addImageCredit(back, 'foods', foodImageIndex);
    inner.append(front, back);
    button.appendChild(inner);
    button.addEventListener('click', () => {
      const flipped = button.classList.toggle('is-flipped');
      button.setAttribute('aria-pressed', String(flipped));
    });
    article.appendChild(button);
    return article;
  }

  function getAttractions(city) {
    if (normalizeCityName(city) === '臺北市') return DATA.taipeiAttractions;
    return DATA.attractions[city] || [];
  }

  function getFoods(city) {
    if (normalizeCityName(city) === '臺北市') return DATA.foods;
    return DATA.foodsByCity[city] || [];
  }

  function createAttractionCard(place, index, city) {
    const article = document.createElement('article');
    article.className = 'attraction-card is-collapsed';
    const stamp = document.createElement('button');
    stamp.className = 'attraction-stamp';
    stamp.type = 'button';
    stamp.setAttribute('aria-expanded', 'false');
    stamp.setAttribute('aria-label', `展開${place.name}的景點介紹`);

    const figure = document.createElement('figure');
    figure.className = 'attraction-photo';
    const image = document.createElement('img');
    image.alt = `${place.name}景點照片`;
    image.loading = 'eager';
    image.src = attractionPlaceholder(place.name);
    if (place.image) {
      image.onerror = () => {
        image.onerror = null;
        image.src = attractionPlaceholder(place.name, '圖片無法載入');
        image.classList.add('image-unavailable');
      };
      image.src = place.image;
    } else {
      image.classList.add('image-unavailable');
    }
    figure.appendChild(image);
    stamp.append(figure);



    const pullout = document.createElement('div');
    pullout.className = 'attraction-pullout';
    const details = document.createElement('div');
    details.className = 'attraction-details';
    details.id = `attraction-details-${index + 1}`;
    const title = document.createElement('h3');
    title.textContent = place.name;
    const address = document.createElement('p');
    address.className = 'attraction-address';
    const mapLink = document.createElement('a');
    mapLink.href = mapsSearch(`${city} ${place.name}`);
    mapLink.target = '_blank';
    mapLink.rel = 'noopener noreferrer';
    mapLink.textContent = place.address;
    address.appendChild(mapLink);
    const description = document.createElement('p');
    description.className = 'attraction-description';
    description.textContent = place.description;
    details.append(title, address, description);
    addAttractionCredit(
      details,
      place.imageCredit || credits.attractions?.find(credit => credit.file === place.image)
    );
    pullout.append(details);
    stamp.setAttribute('aria-controls', details.id);
    article.append(stamp, pullout);

    stamp.addEventListener('click', () => {
      const expanded = article.classList.toggle('is-expanded');
      article.classList.toggle('is-collapsed', !expanded);
      stamp.setAttribute('aria-expanded', String(expanded));
      stamp.setAttribute('aria-label', `${expanded ? '收合' : '展開'}${place.name}的景點介紹`);
    });
    article.addEventListener('pointerenter', () => {
      if (!article.classList.contains('is-collapsed')) stamp.setAttribute('aria-expanded', 'true');
    });
    article.addEventListener('pointerleave', () => {
      if (!article.classList.contains('is-expanded') && !article.contains(document.activeElement)) {
        stamp.setAttribute('aria-expanded', 'false');
      }
    });
    article.addEventListener('focusin', () => {
      if (!article.classList.contains('is-collapsed')) stamp.setAttribute('aria-expanded', 'true');
    });
    article.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!article.classList.contains('is-expanded') && !article.matches(':hover') && !article.contains(document.activeElement)) {
          stamp.setAttribute('aria-expanded', 'false');
        }
      });
    });
    return article;
  }

  function renderCity(city) {
    selectedCity = city;
    foodTitle.textContent = `${city}在地美食`;
    attractionTitle.textContent = `${city}特色景點`;
    foodGrid.innerHTML = '';
    attractionGrid.innerHTML = '';
    getAttractions(city).forEach((place, index) => {
      attractionGrid.appendChild(createAttractionCard(place, index, city));
    });
    getFoods(city).forEach((food, index) => foodGrid.appendChild(createFoodCard(food, index, city)));
    foodSection.hidden = false;
    attractionSection.hidden = false;
  }

  citySelect.addEventListener('change', () => {
    if (!citySelect.value) {
      selectedCity = '';
      hideContent();
      return;
    }
    renderCity(citySelect.value);
  });

  renderRegions();
  renderCityOptions();
  if (selectedCity) {
    renderCity(selectedCity);
    filterHint.textContent = `已依個人位置顯示${selectedRegion}・${selectedCity}，可手動更改。`;
  } else {
    hideContent();
  }

  const topButton = document.querySelector('#topicsTop');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const updateTopButton = () => {
    const visible = window.scrollY > 420;
    topButton.classList.toggle('is-visible', visible);
    topButton.setAttribute('aria-hidden', String(!visible));
    topButton.tabIndex = visible ? 0 : -1;
  };
  topButton.addEventListener('click', () => {
    if (topButton.classList.contains('is-launching')) return;
    topButton.classList.add('is-launching');
    window.setTimeout(() => {
      topButton.classList.remove('is-launching');
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }, reduceMotion ? 0 : 700);
  });
  window.addEventListener('scroll', updateTopButton, { passive: true });
  updateTopButton();

  // 小企鵝的眼睛跟著滑鼠轉
  const eyes = topButton.querySelectorAll('.top-penguin-eye');
  document.addEventListener('pointermove', event => {
    const bounds = topButton.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width * 1.2)));
    const y = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height * 0.4)) / (bounds.height * 1.2)));
    eyes.forEach(eye => { eye.style.setProperty('--ex', x.toFixed(3)); eye.style.setProperty('--ey', y.toFixed(3)); });
  }, { passive: true });

  const blinkTopGhost = () => {
    if (topButton.classList.contains('is-visible')) {
      topButton.classList.add('is-blinking');
      window.setTimeout(() => topButton.classList.remove('is-blinking'), 140);
    }
    window.setTimeout(blinkTopGhost, 1800 + Math.random() * 3200);
  };
  window.setTimeout(blinkTopGhost, 1200 + Math.random() * 1800);
})();