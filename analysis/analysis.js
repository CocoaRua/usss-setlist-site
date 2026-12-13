window.liveData = window.liveData || [];


/* =========================
   公演データの読み込み
========================= */

function addLiveTour(artist, year, liveTitle, performances) {
  window.liveData.push({
    artist,
    year: String(year),
    liveTitle,
    performances: Array.isArray(performances)
      ? performances
      : []
  });
}

window.addLiveTour = addLiveTour;


/* =========================
   初期設定
========================= */

let currentTour = "all";
let currentYear = "all";

let seasonChart = null;
let yearChart = null;

const tourSettings = {
  all: {
    name: "全公演",
    category: null,
    color: "#4387ad"
  },

  spring: {
    name: "春ツアー",
    category: "春",
    color: "#e9a3b9"
  },

  summer: {
    name: "夏ツアー",
    category: "夏",
    color: "#65b8d0"
  },

  halloween: {
    name: "ハロウィン",
    category: "ハロウィン",
    color: "#efa04b"
  }
};

const seasonCategories = [
  { name: "春", color: "#e9a3b9" },
  { name: "夏", color: "#65b8d0" },
  { name: "ハロウィン", color: "#efa04b" },
  { name: "冬", color: "#b4c4e4" }
];


/* =========================
   ページ読み込み時の処理
========================= */

document.addEventListener("DOMContentLoaded", () => {
  setupTourTabs();
  setupYearSelect();
  renderYearOptions();
  renderAnalysis();
});


/* =========================
   ツアータブの切り替え
========================= */

function setupTourTabs() {
  const tabs = document.querySelectorAll(".tour-tab");

  tabs.forEach(tab => {

    tab.classList.toggle(
      "active",
      tab.dataset.tour === currentTour
    );

    tab.addEventListener("click", () => {

      tabs.forEach(item => {
        item.classList.remove("active");
      });

      tab.classList.add("active");

      currentTour = tab.dataset.tour;
      currentYear = "all";

      renderYearOptions();
      renderAnalysis();

    });

  });
}


/* =========================
   年の選択
========================= */

function setupYearSelect() {
  const select = document.getElementById("year-select");

  select.addEventListener("change", () => {
    currentYear = select.value;
    renderAnalysis();
  });
}


/* =========================
   ツアーの種類を判定
========================= */

function getTourType(liveTitle) {

  const title = String(liveTitle || "")
    .normalize("NFKC")
    .toLowerCase();

  if (
    title.includes("happy halloweeeen") ||
    title.includes("halloween") ||
    title.includes("ハロウィン") ||
    title.includes("浦島坂田幽霊船") ||
    title.includes("ハロパ")
  ) {
    return "halloween";
  }

  if (
    title.includes("spring") ||
    title.includes("春ツアー") ||
    title.includes("春の宴") ||
    title.includes("春ツ")
  ) {
    return "spring";
  }

  if (
    title.includes("summer") ||
    title.includes("夏ツアー") ||
    title.includes("夏ツ")
  ) {
    return "summer";
  }

  return "other";
}


/* =========================
   対象ツアーの取得
========================= */

function getTargetTours(year = "all") {

  return window.liveData.filter(live =>

    live.artist === "浦島坂田船" &&

    (
      currentTour === "all" ||
      getTourType(live.liveTitle) === currentTour
    ) &&

    (
      year === "all" ||
      String(live.year) === String(year)
    )

  );
}


/* =========================
   年の選択肢を作成
========================= */

function renderYearOptions() {

  const select = document.getElementById("year-select");

  select.innerHTML = "";

  const allOption = document.createElement("option");

  allOption.value = "all";
  allOption.textContent = "全年";

  select.appendChild(allOption);

  const years = [
    ...new Set(
      getTargetTours().map(live => String(live.year))
    )
  ].sort((a, b) => Number(b) - Number(a));

  years.forEach(year => {

    const option = document.createElement("option");

    option.value = year;
    option.textContent = `${year}年`;

    select.appendChild(option);

  });

  select.value = currentYear;
}


/* =========================
   曲名の取得
   メドレーにも対応
========================= */

function extractSongs(songs, usssOnly = false) {

  const result = [];

  if (!Array.isArray(songs)) {
    return result;
  }

  songs.forEach(song => {

    // メドレーの場合
    if (
      song &&
      !Array.isArray(song) &&
      typeof song === "object" &&
      Array.isArray(song.songs)
    ) {
      result.push(
        ...extractSongs(song.songs, usssOnly)
      );
      return;
    }

    // 曲名
    const name = Array.isArray(song)
      ? song[0]
      : song;

    // アーティスト名
    const artist = Array.isArray(song)
      ? String(song[1] || "").trim()
      : "";

    // 浦島坂田船以外を除外
    if (usssOnly && artist !== "浦島坂田船") {
      return;
    }

    if (
      typeof name === "string" &&
      name.trim()
    ) {
      result.push(name.trim());
    }

  });

  return result;
}


/* =========================
   公演データの取得
========================= */

function getPerformances(tours) {

  const performances = [];

  tours.forEach(live => {

    live.performances.forEach(performance => {

      // 円グラフ用：全アーティスト
      const songs = extractSongs(performance.songs);

      // ランキング用：浦島坂田船のみ
      const rankingSongs =
        extractSongs(performance.songs, true);

      performances.push({
        year: live.year,
        liveTitle: live.liveTitle,
        date: performance.date,
        place: performance.place,
        songs: songs,
        rankingSongs: rankingSongs
      });

    });

  });

  return performances;
}


/* =========================
   楽曲の季節分類
========================= */

function getSongSeason(songName) {

  for (const category of seasonCategories) {

    const songs =
      window.songCategories?.[category.name] || [];

    if (songs.includes(songName)) {
      return category.name;
    }

  }

  return null;
}


/* =========================
   季節曲の判定
========================= */

function isSeasonSong(songName) {

  if (currentTour === "all") {
    return getSongSeason(songName) !== null;
  }

  const category =
    tourSettings[currentTour].category;

  const categorySongs =
    window.songCategories?.[category] || [];

  return categorySongs.includes(songName);
}


/* =========================
   公演データの集計
========================= */

function calculateStatistics(performances) {

  // セトリ登録済みの公演のみ
  const validPerformances = performances.filter(
    performance => performance.songs.length > 0
  );

  let totalSongs = 0;
  let seasonSongs = 0;
  let otherGroupSongs = 0;
  let soloUnitSongs = 0;

  const categoryCounts = {
    "春": 0,
    "夏": 0,
    "ハロウィン": 0,
    "冬": 0
  };

  const songCounts = new Map();

  validPerformances.forEach(performance => {

    // 全アーティストの延べ歌唱曲数
    totalSongs += performance.songs.length;

    // ソロ・ユニット曲
    soloUnitSongs +=
      performance.songs.length -
      performance.rankingSongs.length;

    // 浦島坂田船の曲を分類
    performance.rankingSongs.forEach(song => {

      if (currentTour === "all") {

        const category = getSongSeason(song);

        if (category !== null) {

          categoryCounts[category]++;
          seasonSongs++;

        } else {

          otherGroupSongs++;

        }

      } else {

        if (isSeasonSong(song)) {

          seasonSongs++;

        } else {

          otherGroupSongs++;

        }

      }

    });

    // 同じ公演で同じ曲を複数回歌っても
    // ランキングでは1公演として数える
    const uniqueSongs =
      new Set(performance.rankingSongs);

    uniqueSongs.forEach(song => {

      songCounts.set(
        song,
        (songCounts.get(song) || 0) + 1
      );

    });

  });

  return {

    totalPerformances: performances.length,

    validPerformances: validPerformances.length,

    missingPerformances:
      performances.length - validPerformances.length,

    totalSongs,

    seasonSongs,

    otherGroupSongs,

    soloUnitSongs,

    categoryCounts,

    otherSongs: totalSongs - seasonSongs,

    seasonRate: totalSongs > 0
      ? seasonSongs / totalSongs * 100
      : 0,

    songCounts

  };
}


/* =========================
   分析結果を表示
========================= */

function renderAnalysis() {

  const tours = getTargetTours(currentYear);

  const performances = getPerformances(tours);

  const stats = calculateStatistics(performances);

  const isAll = currentTour === "all";

  const summarySection =
    document.getElementById("summary-section");

  const yearChartSection =
    document.getElementById("year-chart-section");

  // 全公演では集計概要を非表示
  summarySection.hidden = isAll;

  // 全公演では折れ線グラフを非表示
  yearChartSection.hidden = isAll;

  // 季節別の場合のみ表示
  if (!isAll) {

    renderSummary(tours, stats);

    renderYearChart();

  } else {

    if (yearChart) {
      yearChart.destroy();
      yearChart = null;
    }

  }

  // 全タブ共通
  renderSeasonChart(stats);

  renderSongRanking(stats);
}


/* =========================
   集計概要
========================= */

function renderSummary(tours, stats) {

  const container =
    document.getElementById("analysis-summary");

  container.innerHTML = `
    <div class="summary-grid">

      <div class="summary-item">
        <span>対象ツアー数</span>
        <strong>${tours.length}</strong>
      </div>

      <div class="summary-item">
        <span>登録済み公演数</span>
        <strong>${stats.validPerformances}</strong>
      </div>

      <div class="summary-item">
        <span>セトリ未登録公演数</span>
        <strong>${stats.missingPerformances}</strong>
      </div>

      <div class="summary-item">
        <span>延べ歌唱曲数</span>
        <strong>${stats.totalSongs}</strong>
      </div>

      <div class="summary-item">
        <span>季節曲の歌唱回数</span>
        <strong>${stats.seasonSongs}</strong>
      </div>

      <div class="summary-item">
        <span>季節曲の割合</span>
        <strong>
          ${stats.totalSongs
            ? stats.seasonRate.toFixed(1) + "%"
            : "―"}
        </strong>
      </div>

    </div>
  `;
}


/* =========================
   楽曲割合の円グラフ
========================= */

function renderSeasonChart(stats) {

  const setting = tourSettings[currentTour];

  const title =
    document.getElementById("season-chart-title");

  title.textContent =
    `${setting.name}における楽曲の割合`;

  const canvas =
    document.getElementById("season-chart");

  if (seasonChart) {
    seasonChart.destroy();
    seasonChart = null;
  }

  canvas.hidden = stats.totalSongs === 0;

  if (stats.totalSongs === 0) {
    return;
  }

  let labels;
  let values;
  let colors;


  /* 全公演：6区分 */

  if (currentTour === "all") {

    labels = [
      "春曲",
      "夏曲",
      "ハロウィン曲",
      "冬曲",
      "その他の全員曲",
      "ソロ・ユニット曲"
    ];

    values = [
      stats.categoryCounts["春"],
      stats.categoryCounts["夏"],
      stats.categoryCounts["ハロウィン"],
      stats.categoryCounts["冬"],
      stats.otherGroupSongs,
      stats.soloUnitSongs
    ];

    colors = [
      "#e9a3b9",
      "#65b8d0",
      "#efa04b",
      "#b4c4e4",
      "#dce8ef",
      "#bcbcbc"
    ];

  }


  /* 季節別：3区分 */

  else {

    labels = [
      `${setting.category}曲`,
      "その他の全員曲",
      "ソロ・ユニット曲"
    ];

    values = [
      stats.seasonSongs,
      stats.otherGroupSongs,
      stats.soloUnitSongs
    ];

    colors = [
      setting.color,
      "#dce8ef",
      "#bcbcbc"
    ];

  }


  /* 円グラフを描画 */

  seasonChart = new Chart(canvas, {

    type: "pie",

    plugins:
      typeof ChartDataLabels !== "undefined"
        ? [ChartDataLabels]
        : [],

    data: {

      labels: labels,

      datasets: [{

        data: values,

        backgroundColor: colors,

        borderWidth: 0

      }]

    },

    options: {

      responsive: true,
      maintainAspectRatio: false,

      plugins: {

        legend: {

          position: "bottom",

          labels: {

            padding: 20,

            font: {
              size: 13
            }

          }

        },

        datalabels: {

          color: "#333333",

          font: {
            size: 22
          },

          formatter: value => {

            const rate =
              value / stats.totalSongs * 100;

            return rate >= 3
              ? `${rate.toFixed(1)}%`
              : "";

          }

        },

        tooltip: {

          callbacks: {

            label: context => {

              const value = context.raw;

              const rate =
                value / stats.totalSongs * 100;

              return `${context.label}：${value}回（${rate.toFixed(1)}%）`;

            }

          }

        }

      }

    }

  });
}


/* =========================
   楽曲別歌唱率ランキング
========================= */

function renderSongRanking(stats) {

  const container =
    document.getElementById("song-ranking");

  container.innerHTML = "";

  if (stats.validPerformances === 0) {

    container.textContent =
      "集計できる公演データがありません。";

    return;
  }

  // 上位30曲のみ
  const ranking = [...stats.songCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30);

  if (ranking.length === 0) {

    container.textContent =
      "集計対象の楽曲がありません。";

    return;
  }

  let rank = 0;
  let previousCount = -1;

  ranking.forEach(([song, count], index) => {

    // 同じ歌唱回数の場合は同順位
    if (count !== previousCount) {
      rank = index + 1;
    }

    previousCount = count;

    const rate =
      count / stats.validPerformances * 100;

    const item = document.createElement("div");

    item.className = "ranking-item";

    const header = document.createElement("div");

    header.className = "ranking-header";

    const name = document.createElement("span");

    name.textContent = `${rank}位　${song}`;

    const value = document.createElement("span");

    value.textContent =
      `${count}/${stats.validPerformances}公演（${rate.toFixed(1)}%）`;

    header.appendChild(name);
    header.appendChild(value);

    const bar = document.createElement("div");

    bar.className = "ranking-bar";

    const fill = document.createElement("div");

    fill.className = "ranking-bar-fill";

    fill.style.width = `${rate}%`;


    /* 全公演ランキングの色 */

    if (currentTour === "all") {

      fill.style.backgroundColor = "#4387ad";

    }


    /* 季節別ランキングの色 */

    else if (isSeasonSong(song)) {

      fill.style.backgroundColor =
        tourSettings[currentTour].color;

    }

    bar.appendChild(fill);

    item.appendChild(header);
    item.appendChild(bar);

    container.appendChild(item);

  });
}


/* =========================
   年ごとの季節曲割合
========================= */

function renderYearChart() {

  // 全公演では描画しない
  if (currentTour === "all") {
    return;
  }

  const tours = getTargetTours("all");

  const years = [
    ...new Set(
      tours.map(live => String(live.year))
    )
  ].sort((a, b) => Number(a) - Number(b));

  const rates = years.map(year => {

    const performances =
      getPerformances(getTargetTours(year));

    const stats =
      calculateStatistics(performances);

    return stats.totalSongs > 0
      ? Number(stats.seasonRate.toFixed(1))
      : null;

  });

  if (yearChart) {
    yearChart.destroy();
    yearChart = null;
  }

  const canvas =
    document.getElementById("year-chart");

  canvas.hidden =
    !rates.some(rate => rate !== null);

  if (canvas.hidden) {
    return;
  }

  yearChart = new Chart(canvas, {

    type: "line",

    data: {

      labels: years,

      datasets: [{

        label:
          `${tourSettings[currentTour].category}曲の割合`,

        data: rates,

        borderColor:
          tourSettings[currentTour].color,

        backgroundColor:
          tourSettings[currentTour].color,

        pointRadius: 5,

        tension: 0,

        spanGaps: false

      }]

    },

    options: {

      responsive: true,

      maintainAspectRatio: false,

      scales: {

        y: {

          min: 0,

          max: 100,

          ticks: {
            callback: value => `${value}%`
          }

        }

      }

    }

  });
}
