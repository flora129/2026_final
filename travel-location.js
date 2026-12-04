(() => {
  'use strict';

  const data = window.PickMeTopicData;
  const regions = data?.regions || {};
  const cities = Object.values(regions).flat();

  function normalizeName(value) {
    return String(value || '').trim().replace(/台/g, '臺').replace(/\s+/g, '');
  }

  function canonicalCity(value) {
    const normalized = normalizeName(value);
    return cities.find(city => normalizeName(city) === normalized) || '';
  }

  function regionForCity(city) {
    return Object.entries(regions).find(([, regionCities]) => regionCities.includes(city))?.[0] || '';
  }

  function getPreference(user = window.Auth?.user?.()) {
    const city = canonicalCity(user?.city);
    const region = regionForCity(city);
    return city && region ? { city, region } : null;
  }

  function getFoods(city) {
    const selectedCity = canonicalCity(city);
    if (!selectedCity) return [];
    return selectedCity === '臺北市' ? data.foods : data.foodsByCity?.[selectedCity] || [];
  }

  function getAttractions(city) {
    const selectedCity = canonicalCity(city);
    if (!selectedCity) return [];
    return selectedCity === '臺北市' ? data.taipeiAttractions : data.attractions?.[selectedCity] || [];
  }

  function resolveAddress(address = {}) {
    const source = address && typeof address === 'object' ? address : {};
    const candidates = [
      source.city,
      source.municipality,
      source.town,
      source.village,
      source.county,
      source.state_district,
      source.city_district,
    ].map(normalizeName).filter(Boolean);

    const city = cities.find(candidate => {
      const normalizedCity = normalizeName(candidate);
      return candidates.some(value => value === normalizedCity || value.startsWith(normalizedCity));
    });

    return city ? { city, region: regionForCity(city) } : null;
  }

  window.PickMeTravelLocation = Object.freeze({
    canonicalCity,
    getPreference,
    getFoods,
    getAttractions,
    resolveAddress,
  });
})();
