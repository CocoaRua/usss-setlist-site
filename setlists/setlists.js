window.liveData = window.liveData || [];

/*
  ライブツアー形式のデータを登録する
*/
function addLiveTour(
  artist,
  year,
  liveTitle,
  performances
) {
  window.liveData.push({
    artist,
    year: String(year),
    liveTitle,
    performances: Array.isArray(performances)
      ? performances
      : []
  });
}


/*
  別のJSファイルからも確実に呼び出せるようにする
*/
window.addLiveTour = addLiveTour;


let currentLiveArtist = "浦島坂田船";
let currentLiveYear = "";


/*
  HTMLの読み込みが完了してから一覧を作成する
*/
document.addEventListener("DOMContentLoaded", () => {
  setupArtistTabs();
  renderYearTabs();
});


/*
  アーティスト切り替えタブを設定する
*/
function setupArtistTabs() {
  const artistTabs =
    document.querySelectorAll(".live-artist-tab");

  artistTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      artistTabs.forEach(item => {
        item.classList.remove("active");
      });

      tab.classList.add("active");

      currentLiveArtist =
        tab.dataset.artist || "浦島坂田船";

      currentLiveYear = "";

      renderYearTabs();
    });
  });
}


/*
  選択中のアーティストに登録されている年を表示する
*/
function renderYearTabs() {
  const yearTabs =
    document.getElementById("year-tabs");

  const liveTitleList =
    document.getElementById("live-title-list");

  if (!yearTabs) {
    console.error(
      "year-tabs が見つかりません。"
    );
    return;
  }

  if (!liveTitleList) {
    console.error(
      "live-title-list が見つかりません。"
    );
    return;
  }

   yearTabs.innerHTML = "";

  // 浦島坂田船以外は年代タブを非表示にする
  yearTabs.style.display =
    currentLiveArtist === "浦島坂田船"
      ? ""
      : "none";

  // 浦島坂田船以外は全年代の公演を表示する
  if (currentLiveArtist !== "浦島坂田船") {
    currentLiveYear = "";
    renderLiveTitles();
    return;
  }

  const artistData = window.liveData.filter(
    live =>
      live.artist === currentLiveArtist
  );

  const years = [
    ...new Set(
      artistData.map(live => String(live.year))
    )
  ].sort(
    (a, b) => Number(b) - Number(a)
  );

  if (years.length === 0) {
    currentLiveYear = "";

    liveTitleList.innerHTML =
      "<p>登録されているセトリはありません。</p>";

    return;
  }

  /*
    最初は一番新しい年を選択する
  */
  if (
    !currentLiveYear ||
    !years.includes(currentLiveYear)
  ) {
    currentLiveYear = years[0];
  }

  years.forEach(year => {
    const button =
      document.createElement("button");

    button.type = "button";
    button.className = "year-tab";
    button.textContent = year;

    if (year === currentLiveYear) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      currentLiveYear = year;

      yearTabs
        .querySelectorAll(".year-tab")
        .forEach(tab => {
          tab.classList.remove("active");
        });

      button.classList.add("active");

      renderLiveTitles();
    });

    yearTabs.appendChild(button);
  });

  renderLiveTitles();
}


/*
  選択したアーティストと年に該当する
  ライブタイトルを表示する
*/
function renderLiveTitles() {
  const container =
    document.getElementById("live-title-list");

  if (!container) {
    console.error(
      "live-title-list が見つかりません。"
    );
    return;
  }

  container.innerHTML = "";

   const isUSSS =
    currentLiveArtist === "浦島坂田船";

  const selectedLives = window.liveData.filter(
    live =>
      live.artist === currentLiveArtist &&
      (!isUSSS ||
        String(live.year) === currentLiveYear)
  );

  // 浦島坂田船以外は年の古い順に並べる
  if (!isUSSS) {
    selectedLives.sort(
      (a, b) => Number(a.year) - Number(b.year)
    );
  }

  if (selectedLives.length === 0) {
    container.innerHTML = isUSSS
      ? "<p>この年のセトリは登録されていません。</p>"
      : "<p>登録されているセトリはありません。</p>";

    return;
  }

   let previousYear = "";

  selectedLives.forEach(live => {

    // 浦島坂田船以外は年が変わるごとに見出しを追加
    if (
      !isUSSS &&
      String(live.year) !== previousYear
    ) {
      const yearHeading =
        document.createElement("h2");

      yearHeading.className = "live-year-heading";
      yearHeading.textContent = `[${live.year}]`;

      container.appendChild(yearHeading);

      previousYear = String(live.year);
    }

    const liveBlock =
      document.createElement("section");

    liveBlock.className = "tour-block";

    /*
      ライブタイトルを開閉するボタン
    */
    const titleButton =
      document.createElement("button");

    titleButton.type = "button";
    titleButton.className =
      "tour-title-button";

    const titleText =
      document.createElement("span");

    titleText.textContent =
      live.liveTitle || "タイトル未設定";

    const arrow =
      document.createElement("span");

    arrow.className = "accordion-arrow";
    arrow.textContent = "▼";

    titleButton.appendChild(titleText);
    titleButton.appendChild(arrow);

    /*
      公演一覧を入れる場所
    */
    const performanceList =
      document.createElement("div");

    performanceList.className =
      "performance-list hidden";

    const performances =
      Array.isArray(live.performances)
        ? live.performances
        : [];

    if (performances.length === 0) {
      const message =
        document.createElement("p");

      message.textContent =
        "このライブの公演データはありません。";

      performanceList.appendChild(message);
    }

    performances.forEach(performance => {
      performanceList.appendChild(
        createPerformanceBlock(performance)
      );
    });

    titleButton.addEventListener("click", () => {
      titleButton.classList.toggle("open");
      performanceList.classList.toggle("hidden");
    });

    liveBlock.appendChild(titleButton);
    liveBlock.appendChild(performanceList);
    container.appendChild(liveBlock);
  });
}


/*
  公演日・会場・曲一覧を表示するブロックを作る
*/
function createPerformanceBlock(performance) {
  const performanceBlock =
    document.createElement("article");

  const songs =
    Array.isArray(performance?.songs)
      ? performance.songs
      : [];

  performanceBlock.className =
    songs.length === 0
      ? "performance-block no-setlist"
      : "performance-block";

  /*
    公演情報を開閉するボタン
  */
  const performanceButton =
    document.createElement("button");

  performanceButton.type = "button";
  performanceButton.className =
    "performance-button";

  const performanceTitle =
    document.createElement("span");

  /*
    日付と会場を表示
  */
  const performanceInfo = [
    performance?.date,
    performance?.place
  ]
    .filter(Boolean)
    .join("　");

  performanceTitle.textContent =
    performanceInfo || "セットリスト";

  const arrow =
    document.createElement("span");

  arrow.className = "accordion-arrow";
  arrow.textContent = "▼";

  performanceButton.appendChild(
    performanceTitle
  );

  performanceButton.appendChild(
    arrow
  );

  /*
    曲一覧
  */
 
  /*
    曲一覧
  */
 
  /*
    曲一覧
  */
  const setlistArea = document.createElement("div");
  setlistArea.className = "performance-setlist hidden";

  if (songs.length === 0) {
    const message = document.createElement("p");
    message.textContent = "セトリが登録されていません。";
    setlistArea.appendChild(message);
  } else {
    const songList = document.createElement("ol");
    songList.className = "performance-song-list";

    // 番号はJavaScriptで表示し、HTMLの自動番号を無効にする
    songList.style.listStyle = "none";
    songList.style.paddingLeft = "0";
    songList.style.counterReset = "none";

    songs.forEach((song, index) => {
      const songNumber = index + 1;
      const item = document.createElement("li");
      item.style.listStyle = "none";

      // メドレーの場合
      if (
        song &&
        !Array.isArray(song) &&
        typeof song === "object" &&
        Array.isArray(song.songs)
      ) {
        const medleyName = document.createElement("span");
        medleyName.className = "performance-song-name";
        medleyName.textContent =
          `${songNumber}. ${song.medley || "メドレー"}`;

        item.appendChild(medleyName);

        const medleyList = document.createElement("ol");
        medleyList.className = "medley-song-list";
        medleyList.style.listStyle = "none";
        medleyList.style.paddingLeft = "1.5em";
        medleyList.style.counterReset = "none";

        song.songs.forEach((medleySong, subIndex) => {
          const subItem = document.createElement("li");
          subItem.style.listStyle = "none";

          const subNumber = document.createElement("span");
          subNumber.className = "medley-song-number";
          subNumber.textContent =
            `${songNumber}-${subIndex + 1}. `;

          const songName = Array.isArray(medleySong)
            ? medleySong[0] || ""
            : String(medleySong || "");

          const songNote = Array.isArray(medleySong)
            ? medleySong[1] || ""
            : "";

          const name = document.createElement("span");
          name.className = "performance-song-name";
          name.textContent = songName || "曲名未設定";

          subItem.appendChild(subNumber);
          subItem.appendChild(name);

          if (songNote) {
            const note = document.createElement("span");
            note.className = "performance-song-note";
            note.textContent = songNote;
            subItem.appendChild(note);
          }

          medleyList.appendChild(subItem);
        });

        item.appendChild(medleyList);
      } else {
        // 通常の曲の場合
        const songName = Array.isArray(song)
          ? song[0] || ""
          : String(song || "");

        const songNote = Array.isArray(song)
          ? song[1] || ""
          : "";

        const name = document.createElement("span");
        name.className = "performance-song-name";
        name.textContent =
          `${songNumber}. ${songName || "曲名未設定"}`;

        item.appendChild(name);

        if (songNote) {
          const note = document.createElement("span");
          note.className = "performance-song-note";
          note.textContent = songNote;
          item.appendChild(note);
        }
      }

      songList.appendChild(item);
    });

    setlistArea.appendChild(songList);
  }


  performanceButton.addEventListener(
    "click",
    () => {
      performanceButton.classList.toggle(
        "open"
      );

      setlistArea.classList.toggle(
        "hidden"
      );
    }
  );

  performanceBlock.appendChild(
    performanceButton
  );

  performanceBlock.appendChild(
    setlistArea
  );

  return performanceBlock;
}
