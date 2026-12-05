// الطقس — Open-Meteo (مجاني، من غير API key)

const WMO = {
  0:  ["صافي", "☀️"],
  1:  ["صافي إلى حد ما", "🌤️"],
  2:  ["غيوم متفرقة", "⛅"],
  3:  ["غائم", "☁️"],
  45: ["شبورة", "🌫️"],
  48: ["شبورة متجمدة", "🌫️"],
  51: ["رذاذ خفيف", "🌦️"],
  53: ["رذاذ", "🌦️"],
  55: ["رذاذ كثيف", "🌧️"],
  56: ["رذاذ متجمد خفيف", "🌧️"],
  57: ["رذاذ متجمد", "🌧️"],
  61: ["مطر خفيف", "🌦️"],
  63: ["مطر", "🌧️"],
  65: ["مطر غزير", "🌧️"],
  66: ["مطر متجمد خفيف", "🌧️"],
  67: ["مطر متجمد", "🌧️"],
  71: ["ثلج خفيف", "🌨️"],
  73: ["ثلج", "🌨️"],
  75: ["ثلج كثيف", "❄️"],
  77: ["حبيبات ثلج", "🌨️"],
  80: ["زخات مطر خفيفة", "🌦️"],
  81: ["زخات مطر", "🌧️"],
  82: ["زخات مطر قوية", "⛈️"],
  85: ["زخات ثلج", "🌨️"],
  86: ["زخات ثلج كثيفة", "❄️"],
  95: ["عاصفة رعدية", "⛈️"],
  96: ["عاصفة رعدية مع برد", "⛈️"],
  99: ["عاصفة رعدية قوية مع برد", "⛈️"]
};

const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

const el = (id) => document.getElementById(id);
const statusEl = el("status");
const cardEl = el("card");

function info(code) {
  return WMO[code] || ["—", "❔"];
}

function setStatus(msg) {
  statusEl.textContent = msg || "";
}

function showCard() {
  cardEl.classList.remove("hidden");
}

function render(data, placeName) {
  const cur = data.current;
  const daily = data.daily;
  const [desc, emoji] = info(cur.weather_code);

  el("emoji").textContent = emoji;
  el("temp").textContent = Math.round(cur.temperature_2m);
  el("desc").textContent = desc;
  el("city").textContent = placeName;
  el("feels").textContent = `إحساس ${Math.round(cur.apparent_temperature)}°`;
  el("feels2").textContent = `${Math.round(cur.apparent_temperature)}°`;
  el("hum").textContent = `${Math.round(cur.relative_humidity_2m)}%`;
  el("wind").textContent = `${Math.round(cur.wind_speed_10m)} كم/س`;

  const daysEl = el("days");
  daysEl.innerHTML = "";
  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T00:00:00");
    const [, dEmoji] = info(daily.weather_code[i]);
    const box = document.createElement("div");
    box.className = "day";
    box.innerHTML = `
      <div class="d">${i === 0 ? "اليوم" : DAYS[date.getDay()]}</div>
      <div class="e">${dEmoji}</div>
      <div class="t">${Math.round(daily.temperature_2m_max[i])}°</div>
      <div class="lo">${Math.round(daily.temperature_2m_min[i])}°</div>
    `;
    daysEl.appendChild(box);
  }
  showCard();
}

async function fetchWeather(lat, lon, name) {
  setStatus("بجيب الطقس...");
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("فشل الاتصال");
    const data = await res.json();
    render(data, name);
    setStatus("");
  } catch (err) {
    setStatus("معرفتش أجيب الطقس، جرب تاني.");
  }
}

async function searchCity(name) {
  if (!name.trim()) return;
  setStatus("بدور على المدينة...");
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}` +
      `&count=1&language=ar&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.results || !data.results.length) {
      setStatus("مفيش مدينة بالاسم ده، جرب اسم تاني.");
      return;
    }
    const p = data.results[0];
    const label = [p.name, p.country].filter(Boolean).join("، ");
    fetchWeather(p.latitude, p.longitude, label);
  } catch (err) {
    setStatus("حصلت مشكلة في البحث.");
  }
}

el("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  searchCity(el("cityInput").value);
});

el("locBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("جهازك مش بيدعم تحديد الموقع.");
    return;
  }
  setStatus("بحدد موقعك...");
  navigator.geolocation.getCurrentPosition(
    (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, "موقعك الحالي"),
    () => setStatus("مش قادر أوصل لموقعك.")
  );
});

// أول ما تفتح الصفحة
searchCity("Cairo");
