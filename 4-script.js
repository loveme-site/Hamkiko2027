// الطقس — بيانات حقيقية من Open-Meteo (مجاني، من غير مفتاح)

const WMO = {
  0:["صافي","☀️"], 1:["صافي إلى حد ما","🌤️"], 2:["غيوم متفرقة","⛅"], 3:["غائم","☁️"],
  45:["شبورة","🌫️"], 48:["شبورة متجمدة","🌫️"],
  51:["رذاذ خفيف","🌦️"], 53:["رذاذ","🌦️"], 55:["رذاذ كثيف","🌧️"],
  56:["رذاذ متجمد","🌧️"], 57:["رذاذ متجمد","🌧️"],
  61:["مطر خفيف","🌦️"], 63:["مطر","🌧️"], 65:["مطر غزير","🌧️"],
  66:["مطر متجمد","🌧️"], 67:["مطر متجمد","🌧️"],
  71:["ثلج خفيف","🌨️"], 73:["ثلج","🌨️"], 75:["ثلج كثيف","❄️"], 77:["حبيبات ثلج","🌨️"],
  80:["زخات خفيفة","🌦️"], 81:["زخات مطر","🌧️"], 82:["زخات قوية","⛈️"],
  85:["زخات ثلج","🌨️"], 86:["زخات ثلج كثيفة","❄️"],
  95:["عاصفة رعدية","⛈️"], 96:["عاصفة مع برد","⛈️"], 99:["عاصفة قوية مع برد","⛈️"]
};

const DAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const contentEl = $("content");

function info(code) { return WMO[code] || ["—", "❔"]; }

function two(n) { return String(n).padStart(2, "0"); }

function hhmm(iso) {
  const d = new Date(iso);
  return two(d.getHours()) + ":" + two(d.getMinutes());
}

function setStatus(msg) { statusEl.textContent = msg || ""; }

function render(data, place) {
  const cur = data.current;
  const daily = data.daily;
  const hourly = data.hourly;
  const [desc, emoji] = info(cur.weather_code);

  $("city").textContent = place;
  $("temp").textContent = Math.round(cur.temperature_2m);
  $("desc").textContent = emoji + "  " + desc;
  $("updated").textContent = "آخر تحديث " + hhmm(cur.time) + " • " + data.timezone_abbreviation;

  $("feels").textContent = Math.round(cur.apparent_temperature) + "°";
  $("hum").textContent = Math.round(cur.relative_humidity_2m) + "%";
  $("wind").textContent = Math.round(cur.wind_speed_10m);
  $("press").textContent = Math.round(cur.pressure_msl);
  $("uv").textContent = daily.uv_index_max && daily.uv_index_max[0] != null
    ? Math.round(daily.uv_index_max[0]) : "—";
  $("sunrise").textContent = daily.sunrise ? hhmm(daily.sunrise[0]) : "—";
  $("sunset").textContent = daily.sunset ? hhmm(daily.sunset[0]) : "—";

  // الساعات القادمة
  const hoursEl = $("hours");
  hoursEl.innerHTML = "";
  const nowIso = cur.time.slice(0, 13);
  let start = hourly.time.findIndex((t) => t.slice(0, 13) === nowIso);
  if (start < 0) start = 0;
  for (let k = start; k < Math.min(start + 12, hourly.time.length); k++) {
    const [, hEmoji] = info(hourly.weather_code[k]);
    const box = document.createElement("div");
    box.className = "hour";
    box.innerHTML =
      '<div class="t">' + (k === start ? "الآن" : hhmm(hourly.time[k])) + '</div>' +
      '<div class="i">' + hEmoji + '</div>' +
      '<div class="v">' + Math.round(hourly.temperature_2m[k]) + '°</div>';
    hoursEl.appendChild(box);
  }

  // ٧ أيام
  const daysEl = $("days");
  daysEl.innerHTML = "";
  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T00:00:00");
    const [, dEmoji] = info(daily.weather_code[i]);
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
      '<div class="d">' + (i === 0 ? "اليوم" : DAYS[date.getDay()]) + '</div>' +
      '<div class="i">' + dEmoji + '</div>' +
      '<div class="rng"><b>' + Math.round(daily.temperature_2m_max[i]) + '°</b><span>' +
      Math.round(daily.temperature_2m_min[i]) + '°</span></div>';
    daysEl.appendChild(row);
  }

  contentEl.classList.remove("hidden");
}

async function fetchWeather(lat, lon, name) {
  setStatus("بيجيب البيانات...");
  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl" +
      "&hourly=temperature_2m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max" +
      "&timezone=auto&forecast_days=7";
    const res = await fetch(url);
    if (!res.ok) throw new Error("bad response");
    const data = await res.json();
    render(data, name);
    setStatus("");
  } catch (e) {
    setStatus("مش قادر يجيب البيانات، جرب تاني.");
  }
}

async function searchCity(name) {
  if (!name.trim()) return;
  setStatus("بيدور على المدينة...");
  try {
    const url = "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(name) + "&count=1&language=ar&format=json";
    const res = await fetch(url);
    const data = await res.json();
    if (!data.results || !data.results.length) {
      setStatus("مفيش مدينة بالاسم ده.");
      return;
    }
    const p = data.results[0];
    const label = [p.name, p.admin1, p.country].filter(Boolean).join("، ");
    fetchWeather(p.latitude, p.longitude, label);
  } catch (e) {
    setStatus("حصلت مشكلة في البحث.");
  }
}

$("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  searchCity($("cityInput").value);
});

$("locBtn").addEventListener("click", () => {
  if (!navigator.geolocation) { setStatus("جهازك مش بيدعم تحديد الموقع."); return; }
  setStatus("بيحدد موقعك...");
  navigator.geolocation.getCurrentPosition(
    (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, "موقعك الحالي"),
    () => setStatus("مش قادر يوصل لموقعك.")
  );
});

searchCity("Cairo");
