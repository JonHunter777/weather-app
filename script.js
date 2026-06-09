

const API_KEY = '6e5319283dc2efdf8c1dca8a785b7912'; 

const BASE = 'https://api.openweathermap.org/data/2.5';
const HAS_KEY = API_KEY && API_KEY !== '';


const $ = (id) => document.getElementById(id);
const els = {
  bgA: $('bgA'), bgB: $('bgB'), rain: $('rain'),
  demoBanner: $('demoBanner'),
  searchForm: $('searchForm'), cityInput: $('cityInput'),
  cityName: $('cityName'), cityCountry: $('cityCountry'), cardCity: $('cardCity'),
  cardWeather: $('cardWeather'), cardTime: $('cardTime'), cardAir: $('cardAir'),
  weatherIcon: $('weatherIcon'), temp: $('temp'), desc: $('desc'),
  clock: $('clock'), date: $('date'), zone: $('zone'),
  aqiValue: $('aqiValue'), aqiScale: $('aqiScale'), aqiStatus: $('aqiStatus'),
};

const COUNTRIES = new Intl.DisplayNames(['uk'], { type: 'region' });


let activeLayer = 'A';            // який фоновий шар зараз показано
let currentBg = '';               // поточне зображення фону
let clockTimer = null;            // інтервал годинника
let timezoneOffset = 0;           // зсув часу міста (сек від UTC)


function setBackground(name){
  const url = `img/${name}.png`;
  if (url === currentBg) return;
  currentBg = url;

  const show = activeLayer === 'A' ? els.bgB : els.bgA;
  const hide = activeLayer === 'A' ? els.bgA : els.bgB;

  const img = new Image();
  img.onload = () => {
    show.style.backgroundImage = `url("${url}")`;
    show.classList.add('is-active');
    hide.classList.remove('is-active');
    activeLayer = activeLayer === 'A' ? 'B' : 'A';
  };
  img.src = url;
}


function chooseBackground(nowSec, sunriseSec, sunsetSec, weatherId){
  const isRain = isRainCode(weatherId);
  const isCloudy = isCloudyCode(weatherId);
  const HALF_HR = 30 * 60;

  const nearSunrise = Math.abs(nowSec - sunriseSec) <= HALF_HR;
  const nearSunset  = Math.abs(nowSec - sunsetSec)  <= HALF_HR;
  const isDay = nowSec >= sunriseSec && nowSec <= sunsetSec;

  let bg;
  if (nearSunrise) {
    bg = 'sunrise';
  } else if (nearSunset) {
    bg = 'sunset';
  } else if (isDay) {
    bg = (isRain || isCloudy) ? 'cloudy' : 'sunny';
  } else {
    bg = isRain ? 'night_rain' : 'night';
  }

  setBackground(bg);
  toggleRain(isRain);
}


function isRainCode(id){
  
  return (id >= 200 && id < 600);
}
function isCloudyCode(id){
  
  return (id >= 600 && id < 800) || (id > 800 && id < 900);
}


const rainFx = (() => {
  const canvas = els.rain;
  const ctx = canvas.getContext('2d');
  let drops = [], raf = null, running = false, w = 0, h = 0, dpr = 1;

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeDrops(){
    const count = Math.round((w * h) / 5200);
    drops = Array.from({ length: count }, () => spawn(true));
  }
  function spawn(initial){
    const speed = 4 + Math.random() * 9;       
    return {
      x: Math.random() * w,
      y: initial ? Math.random() * h : -20,
      len: 8 + Math.random() * 18,             
      speed,
      thick: 0.6 + Math.random() * 1.3,        
      alpha: 0.10 + Math.random() * 0.30,      
    };
  }

  function frame(){
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const d of drops){
      ctx.strokeStyle = `rgba(200,225,255,${d.alpha})`;
      ctx.lineWidth = d.thick;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.speed * 0.35, d.y + d.len); 
      ctx.stroke();
      d.y += d.speed;
      d.x += d.speed * 0.18;
      if (d.y > h + 20){ Object.assign(d, spawn(false)); }
    }
    raf = requestAnimationFrame(frame);
  }

  function start(){
    if (running) return;
    running = true;
    resize(); makeDrops();
    canvas.style.opacity = '1';
    frame();
  }
  function stop(){
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    canvas.style.opacity = '0';
    setTimeout(() => { if (!running) ctx.clearRect(0, 0, w, h); }, 400);
  }
  window.addEventListener('resize', () => { if (running){ resize(); makeDrops(); } });
  canvas.style.transition = 'opacity .5s ease';
  return { start, stop };
})();

function toggleRain(on){ on ? rainFx.start() : rainFx.stop(); }


function startClock(offsetSec){
  timezoneOffset = offsetSec;
  if (clockTimer) clearInterval(clockTimer);
  tickClock();
  els.cardTime.classList.add('is-ready');
  clockTimer = setInterval(tickClock, 1000);
}
function cityNow(){
  
  const utcMs = Date.now() + (new Date().getTimezoneOffset() * 60000);
  return new Date(utcMs + timezoneOffset * 1000);
}
function tickClock(){
  const d = cityNow();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  els.clock.textContent = `${hh}:${mm}`;
  els.clock.dataset.sec = ss;
  els.date.textContent = d.toLocaleDateString('uk-UA', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
  const sign = timezoneOffset >= 0 ? '+' : '−';
  const hrs = Math.abs(timezoneOffset) / 3600;
  els.zone.textContent = `UTC${sign}${hrs % 1 === 0 ? hrs : hrs.toFixed(1)} · місцевий час`;
}


const AQI_LABELS = ['—', 'Відмінне', 'Добре', 'Помірне', 'Погане', 'Дуже погане'];
const AQI_COLORS = ['rgba(255,255,255,.22)', '#3ddc84', '#a8e05f', '#ffd23f', '#ff8c42', '#ff5252'];

function renderAir(data){
  const item = data?.list?.[0];
  if (!item){ return; }
  const aqi = item.main.aqi; // 1..5
  els.aqiValue.textContent = aqi;
  els.aqiStatus.textContent = AQI_LABELS[aqi] || '—';
  els.aqiStatus.style.color = AQI_COLORS[aqi];

  [...els.aqiScale.children].forEach((bar, i) => {
    bar.style.background = i < aqi ? AQI_COLORS[aqi] : 'rgba(255,255,255,0.22)';
  });
  els.cardAir.classList.add('is-ready');
}


function renderWeather(data){
  let cityLabel = data.name;
  let countryLabel = COUNTRIES.of(data.sys.country) || data.sys.country;
  if (data._display){
    cityLabel = data._display.name || cityLabel;
    
    countryLabel = data._display.country
      || (data._display.countryCode ? COUNTRIES.of(data._display.countryCode) : '')
      || countryLabel;
  }
  els.cityName.textContent = cityLabel;
  els.cityCountry.textContent = countryLabel;
  els.cardCity.classList.remove('is-error');
  els.cardCity.classList.add('is-ready');

  els.temp.textContent = `${Math.round(data.main.temp)}°`;
  els.desc.textContent = data.weather[0].description;
  els.cardWeather.classList.add('is-ready');

  const icon = data.weather[0].icon;
  els.weatherIcon.innerHTML =
    `<img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="${data.weather[0].description}">`;

  
  startClock(data.timezone);

  
  const local = cityNow();
  const nowSec = local.getHours()*3600 + local.getMinutes()*60 + local.getSeconds();
  const sunrise = new Date((data.sys.sunrise + data.timezone) * 1000);
  const sunset  = new Date((data.sys.sunset  + data.timezone) * 1000);
  const toSec = (d) => d.getUTCHours()*3600 + d.getUTCMinutes()*60 + d.getUTCSeconds();
  chooseBackground(nowSec, toSec(sunrise), toSec(sunset), data.weather[0].id);
}


async function fetchByCity(city){
  
  const geo = await geocode(city);
  
  const data = await fetchByCoords(geo.lat, geo.lon);
  
  data._display = geo;
  return data;
}


async function geocode(name){
  const url = `https://nominatim.openstreetmap.org/search`
    + `?q=${encodeURIComponent(name)}`
    + `&format=json&limit=1&addressdetails=1&accept-language=uk`;
  let r;
  try{
    r = await fetch(url, { headers: { 'Accept': 'application/json' } });
  }catch(e){
    throw new Error('Місто не знайдено');
  }
  if (!r.ok) throw new Error('Місто не знайдено');
  const list = await r.json();
  if (!list || !list.length) throw new Error('Місто не знайдено');

  const g = list[0];
  const a = g.address || {};
  const cityName = a.city || a.town || a.village || a.municipality
    || a.county || (g.display_name || '').split(',')[0] || name;

  return {
    lat: parseFloat(g.lat),
    lon: parseFloat(g.lon),
    name: cityName,
    country: a.country || '',          
    countryCode: (a.country_code || '').toUpperCase(),
  };
}
async function fetchByCoords(lat, lon){
  const url = `${BASE}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=uk`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(errMsg(r.status));
  return r.json();
}
async function fetchAir(lat, lon){
  const url = `${BASE}/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(errMsg(r.status, 'Помилка AQI'));
  return r.json();
}

function errMsg(status, notFound){
  if (status === 401) return 'Ключ ще не активний (зачекайте до 2 год)';
  if (status === 404 && notFound) return notFound;
  if (status === 429) return 'Перевищено ліміт запитів';
  return 'Помилка запиту';
}

async function loadWeather(promise){
  try{
    const data = await promise;
    renderWeather(data);
    const air = await fetchAir(data.coord.lat, data.coord.lon);
    renderAir(air);
  }catch(err){
    showError(err.message || 'Щось пішло не так');
  }
}

function showError(){
  
  if (clockTimer){ clearInterval(clockTimer); clockTimer = null; }
  ['cardCity','cardWeather','cardTime','cardAir'].forEach(k =>
    els[k].classList.remove('is-ready', 'is-error'));
  [els.cityName, els.cityCountry, els.temp, els.desc, els.clock, els.date,
   els.zone, els.aqiValue, els.aqiStatus].forEach(el => { if (el) el.textContent = ''; });
  els.weatherIcon.innerHTML = '';
  [...els.aqiScale.children].forEach(b => b.style.background = 'rgba(255,255,255,0.22)');
}


const DEMO = {
  'fuji':  demoCity('Фуджікавагутіко', 'JP', 9, 800, 'ясно', -1, 32400, 0.30, 0.65),
  'kyiv':  demoCity('Київ', 'UA', 14, 500, 'легкий дощ', 11, 10800, 0.62, 0.45),
  'tokyo': demoCity('Токіо', 'JP', 22, 802, 'хмарно', 23, 32400, 0.05, 0.80),
  'london':demoCity('Лондон', 'GB', 11, 500, 'дощ', 9, 3600, 0.70, 0.50),
};
function demoCity(name, country, temp, id, desc, feels, tz, sunFrac, setFrac){
  return { name, country, temp, id, desc, feels, tz, sunFrac, setFrac };
}
const DEMO_ALIASES = {
  'fuji':['fuji','фуджі','фудзі','fujikawaguchiko'],
  'kyiv':['kyiv','kiev','київ','киев'],
  'tokyo':['tokyo','токіо','токио'],
  'london':['london','лондон'],
};
function matchDemo(input){
  const q = input.trim().toLowerCase();
  for (const [key, names] of Object.entries(DEMO_ALIASES)){
    if (names.some(n => n.startsWith(q) || q.startsWith(n))) return key;
  }
  return 'fuji';
}
function runDemo(key){
  const d = DEMO[key] || DEMO['fuji'];
  startClock(d.tz);
  els.cardCity.classList.add('is-ready');
  els.cardWeather.classList.add('is-ready');
  els.cityName.textContent = d.name;
  els.cityCountry.textContent = COUNTRIES.of(d.country) || d.country;
  els.cardCity.classList.remove('is-error');
  els.temp.textContent = `${d.temp}°`;
  els.desc.textContent = d.desc;
  const icon = demoIcon(d.id);
  els.weatherIcon.innerHTML = `<img src="https://openweathermap.org/img/wn/${icon}@4x.png" alt="${d.desc}">`;

  const local = cityNow();
  const nowSec = local.getHours()*3600 + local.getMinutes()*60 + local.getSeconds();
  chooseBackground(nowSec, 6*3600, 18.5*3600, d.id);

  const aqi = d.id < 600 ? 3 : 2;
  renderAir({ list:[{ main:{ aqi }, components:{ pm2_5: 8 + aqi*6, pm10: 12 + aqi*9 } }] });
}
function demoIcon(id){
  if (id < 600) return '10d';
  if (id === 800) return '01d';
  if (id > 800) return '03d';
  return '13d';
}


function init(){
 
  setBackground('sunny');

  if (!HAS_KEY){
    els.demoBanner.hidden = false;
    els.cityInput.placeholder = 'Спробуйте: Київ, Tokyo, London…';
    runDemo('fuji');
    return;
  }

  
  if (navigator.geolocation){
    navigator.geolocation.getCurrentPosition(
      (pos) => loadWeather(fetchByCoords(pos.coords.latitude, pos.coords.longitude)),
      ()    => loadWeather(fetchByCity('Kyiv')), 
      { timeout: 8000 }
    );
  } else {
    loadWeather(fetchByCity('Kyiv'));
  }
}


els.searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = els.cityInput.value.trim();
  if (!city) return;
  if (HAS_KEY){
    loadWeather(fetchByCity(city));
  } else {
    runDemo(matchDemo(city));
  }
  els.cityInput.blur();
});

init();
