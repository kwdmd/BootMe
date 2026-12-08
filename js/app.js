(() => {
  "use strict";
  const { data, albums, libraryBooks, gameEntries, musicAvatars } = bootContent;
  const {
    element,
    Fragment,
    useState,
    useEffect,
    useLayoutEffect,
    useRef,
    useId,
    createRoot,
    BatteryFull,
    Disc3,
    Flag,
    Heart,
    Image,
    Music2,
    Pause,
    Play,
    Power,
    RotateCcw,
    Search,
    SkipBack,
    SkipForward,
    Star,
    Undo2,
    UserRound,
    Volume1,
    Volume2,
    VolumeX,
    Wifi,
    X,
  } = window.BootLibraries;

  // SVG는 한 번만 읽고, 상호작용하는 화면 요소만 다시 렌더링합니다.
  function artworkFromTemplate(templateId) {
    const svg = document.getElementById(templateId).content.firstElementChild;
    return element("svg", {
      className: svg.getAttribute("class") || undefined,
      viewBox: svg.getAttribute("viewBox"),
      preserveAspectRatio: svg.getAttribute("preserveAspectRatio") || undefined,
      "aria-hidden": true,
      dangerouslySetInnerHTML: { __html: svg.innerHTML },
    });
  }

  const deskArtwork = artworkFromTemplate("desk-artwork");
  const caseArtwork = artworkFromTemplate("case-artwork");

  // ── 지뢰찾기 ──

  const width = 9,
    total = width * width,
    mineCount = 10;
  const fresh = () => ({ mines: null, open: new Set(), flags: new Set(), hit: null });
  function neighbors(cell) {
    const row = Math.floor(cell / width),
      col = cell % width;
    const result = [];
    for (let y = Math.max(0, row - 1); y <= Math.min(width - 1, row + 1); y++)
      for (let x = Math.max(0, col - 1); x <= Math.min(width - 1, col + 1); x++)
        if (y * width + x !== cell) result.push(y * width + x);
    return result;
  }
  function plant(first) {
    const avoid = new Set([first, ...neighbors(first)]);
    const field = new Set();
    while (field.size < mineCount) {
      const index = Math.floor(Math.random() * total);
      if (!avoid.has(index)) field.add(index);
    }
    return field;
  }
  const count = (cell, mines) => neighbors(cell).filter((i) => mines.has(i)).length;
  function Mines() {
    const [board, setBoard] = useState(fresh);
    const [flagMode, setFlagMode] = useState(false);
    const [focusedCell, setFocusedCell] = useState(0);
    const won = board.open.size === total - mineCount;
    const ended = won || board.hit !== null;
    function reset() {
      setBoard(fresh());
      setFlagMode(false);
      setFocusedCell(0);
    }
    function toggle(cell) {
      if (ended || board.open.has(cell)) return;
      const flags = new Set(board.flags);
      if (flags.has(cell)) flags.delete(cell);
      else if (flags.size < mineCount) flags.add(cell);
      setBoard({ ...board, flags });
    }
    function reveal(cell) {
      if (ended || board.flags.has(cell) || board.open.has(cell)) return;
      const mines = board.mines ?? plant(cell);
      if (mines.has(cell)) {
        setBoard({ ...board, mines, hit: cell });
        return;
      }
      const open = new Set(board.open);
      const queue = [cell];
      while (queue.length) {
        const next = queue.pop();
        if (open.has(next) || board.flags.has(next) || mines.has(next)) continue;
        open.add(next);
        if (count(next, mines) === 0) queue.push(...neighbors(next));
      }
      setBoard({ ...board, mines, open });
    }
    return element(
      "div",
      { className: "mines-game" },
      element(
        "h2",
        { className: "win-game-title" },
        element(AppGlyph, { id: "mines" }),
        "지뢰찾기",
      ),
      element(
        "div",
        { className: "game-toolbar" },
        element("button", { onClick: reset }, element(RotateCcw, { size: 15 }), " 새 게임"),
        element(
          "button",
          { "aria-pressed": flagMode, onClick: () => setFlagMode(!flagMode) },
          element(Flag, { size: 15 }),
          " 깃발 모드",
        ),
        element(
          "output",
          { "aria-label": "남은 깃발" },
          mineCount - (won ? mineCount : board.flags.size),
        ),
      ),
      element(
        "p",
        { className: "game-help" },
        "칸을 열어 지뢰를 피하세요. 우클릭, F 키 또는 깃발 모드로 위치를 표시할 수 있어요.",
      ),
      element(
        "div",
        { className: "mine-board", role: "group", "aria-label": "9×9 지뢰밭" },
        Array.from({ length: total }, (_, cell) => {
          const open = board.open.has(cell),
            flag = board.flags.has(cell);
          const mine = Boolean(board.mines?.has(cell));
          const num = open && board.mines ? count(cell, board.mines) : 0;
          const shownMine = ended && mine;
          const label = shownMine
            ? "지뢰"
            : open
              ? num
                ? "주변 지뢰 " + num
                : "빈 칸"
              : flag
                ? "깃발"
                : "닫힌 칸";
          return element(
            "button",

            {
              key: cell,

              type: "button",

              className:
                "mine-cell " + (open ? "revealed " : "") + (cell === board.hit ? "hit" : ""),

              "data-number": num || void 0,

              "aria-label":
                Math.floor(cell / width) + 1 + "행 " + ((cell % width) + 1) + "열 " + label,

              tabIndex: cell === focusedCell ? 0 : -1,

              onFocus: () => setFocusedCell(cell),

              onClick: () => (flagMode ? toggle(cell) : reveal(cell)),

              onContextMenu: (e) => {
                e.preventDefault();
                toggle(cell);
              },

              onKeyDown: (e) => {
                if (e.key.toLowerCase() === "f") {
                  e.preventDefault();
                  toggle(cell);
                }
                const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -width, ArrowDown: width };
                if (e.key in offsets) {
                  e.preventDefault();
                  const next = cell + offsets[e.key];
                  if (
                    next >= 0 &&
                    next < total &&
                    (Math.abs(offsets[e.key]) === width ||
                      Math.floor(next / width) === Math.floor(cell / width))
                  ) {
                    const target = e.currentTarget.parentElement?.children[next];
                    if (target instanceof HTMLElement) target.focus();
                  }
                }
              },
            },

            shownMine
              ? won
                ? element(Flag, { size: 16 })
                : "✹"
              : flag
                ? element(Flag, { size: 16 })
                : num || "",
          );
        }),
      ),
      element(
        "p",
        { className: "game-status", role: "status" },
        won
          ? "성공! 안전한 칸을 모두 찾았어요."
          : ended
            ? "지뢰를 밟았어요. 새 게임을 시작할 수 있어요."
            : board.mines
              ? "안전한 칸 " + board.open.size + " / " + (total - mineCount)
              : "첫 칸은 안전해요.",
      ),
    );
  }

  // ── 솔리테어 ──

  const suits = ["♠", "♥", "♣", "♦"];
  const suitNames = ["스페이드", "하트", "클로버", "다이아몬드"];
  const red = (card) => card.suit % 2 === 1;
  const rank = (n) => ({ 1: "A", 11: "J", 12: "Q", 13: "K" })[n] ?? String(n);
  const name = (card) => suitNames[card.suit] + " " + rank(card.rank);
  function deal() {
    const deck = suits.flatMap((_, suit) =>
      Array.from({ length: 13 }, (_2, i) => ({ suit, rank: i + 1, up: false })),
    );
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const tableau = Array.from({ length: 7 }, (_, i) =>
      deck.splice(0, i + 1).map((card, j) => ({ ...card, up: j === i })),
    );
    return { stock: deck, waste: [], tableau, foundation: suits.map(() => []) };
  }
  function selectedCards(game, source) {
    switch (source.kind) {
      case "waste":
        return game.waste.slice(-1);
      case "foundation":
        return game.foundation[source.column].slice(-1);
      case "tableau":
        return game.tableau[source.column].slice(source.index);
    }
  }
  function transfer(game, source, target) {
    if (source.kind === target.kind && source.column === target.column) return null;
    const cards = selectedCards(game, source),
      first = cards[0];
    if (!first?.up) return null;
    const destination = game[target.kind][target.column];
    const top = destination.at(-1);
    const legal =
      target.kind === "foundation"
        ? cards.length === 1 && first.suit === target.column && first.rank === (top?.rank ?? 0) + 1
        : top
          ? top.up && top.rank === first.rank + 1 && red(top) !== red(first)
          : first.rank === 13;
    if (!legal) return null;
    const next = { ...game, tableau: [...game.tableau], foundation: [...game.foundation] };
    if (source.kind === "waste") next.waste = game.waste.slice(0, -1);
    else if (source.kind === "foundation")
      next.foundation[source.column] = game.foundation[source.column].slice(0, -1);
    else {
      const rest = game.tableau[source.column].slice(0, source.index);
      const last = rest.at(-1);
      if (last && !last.up) rest[rest.length - 1] = { ...last, up: true };
      next.tableau[source.column] = rest;
    }
    next[target.kind][target.column] = [...destination, ...cards];
    return next;
  }
  function Face({ card }) {
    return element(
      Fragment,
      null,
      element(
        "span",
        { className: "card-corner" },
        element("b", null, rank(card.rank)),
        element("span", null, suits[card.suit]),
      ),
      element("span", { className: "card-emblem", "aria-hidden": "true" }, suits[card.suit]),
    );
  }
  function Solitaire() {
    const [game, setGame] = useState(deal);
    const [history, setHistory] = useState([]);
    const [selection, setSelection] = useState(null);
    const [message, setMessage] = useState("");
    const completed = game.foundation.reduce((sum, pile) => sum + pile.length, 0);
    const won = completed === 52;
    function commit(next) {
      setHistory([...history, game]);
      setGame(next);
      setSelection(null);
      setMessage("");
    }
    function draw() {
      const card = game.stock.at(-1);
      if (card)
        commit({
          ...game,
          stock: game.stock.slice(0, -1),
          waste: [...game.waste, { ...card, up: true }],
        });
      else if (game.waste.length) commit({ ...game, stock: [...game.waste].reverse(), waste: [] });
    }
    function reset() {
      setGame(deal());
      setHistory([]);
      setSelection(null);
      setMessage("");
    }
    function undo() {
      const previous = history.at(-1);
      if (previous) {
        setGame(previous);
        setHistory(history.slice(0, -1));
        setSelection(null);
        setMessage("이전 상태로 되돌렸어요.");
      }
    }
    function choose(source, target) {
      if (won) return;
      if (selection && target) {
        const next = transfer(game, selection, target);
        if (next) {
          commit(next);
          return;
        }
        if (!source) {
          setMessage("이 위치에는 놓을 수 없어요.");
          return;
        }
        setMessage("");
      }
      const repeated = JSON.stringify(source) === JSON.stringify(selection);
      setSelection(repeated ? null : source);
      if (!repeated && source) setMessage(name(selectedCards(game, source)[0]) + " 선택됨");
      else setMessage("");
    }
    const waste = game.waste.at(-1);
    const valid = (target) => Boolean(selection && transfer(game, selection, target));
    return element(
      "div",
      { className: "solitaire-game" },
      element(
        "h2",
        { className: "win-game-title" },
        element(AppGlyph, { id: "solitaire" }),
        "솔리테어",
      ),
      element(
        "div",
        { className: "game-toolbar" },
        element("button", { onClick: reset }, element(RotateCcw, { size: 15 }), " 새 게임"),
        element(
          "button",
          { onClick: undo, disabled: !history.length },
          element(Undo2, { size: 15 }),
          " 실행 취소",
        ),
        element("output", { "aria-label": "옮긴 카드 수" }, completed, " / 52"),
      ),
      element(
        "p",
        { className: "game-help" },
        "카드를 누르고 놓을 곳을 선택하세요. 아래는 색을 번갈아 내림차순, 위는 같은 무늬끼리 A부터 오름차순이에요. 빈 열에는 K를 놓을 수 있어요.",
      ),
      element(
        "div",
        { className: "card-table" },
        element(
          "div",
          { className: "solitaire-row" },
          element(
            "button",
            {
              className: "playing-card " + (game.stock.length ? "card-back" : "card-empty"),
              onClick: draw,
              disabled: won || (!game.stock.length && !game.waste.length),
              "aria-label": game.stock.length ? "카드 한 장 뽑기" : "뽑기 더미 다시 채우기",
            },
            game.stock.length
              ? element("span", { className: "back-mark", "aria-hidden": "true" }, "✦")
              : element(RotateCcw, { size: 19 }),
          ),
          element(
            "button",
            {
              className:
                "playing-card " + (waste ? (red(waste) ? "card-red" : "card-black") : "card-empty"),
              disabled: !waste,
              "aria-label": waste ? "뽑은 카드 " + name(waste) : "빈 뽑은 카드 칸",
              "aria-pressed": selection?.kind === "waste",
              onClick: () => choose({ kind: "waste" }),
            },
            waste && element(Face, { card: waste }),
          ),
          element("span", { "aria-hidden": "true" }),
          game.foundation.map((pile, column) => {
            const card = pile.at(-1);
            const target = { kind: "foundation", column };
            return element(
              "button",
              {
                key: column,
                className:
                  "playing-card " +
                  (card ? (red(card) ? "card-red" : "card-black") : "card-empty") +
                  (valid(target) ? " card-target" : ""),
                "aria-label":
                  suitNames[column] + " 정리 더미" + (card ? " " + rank(card.rank) : " 빈 칸"),
                "aria-pressed": selection?.kind === "foundation" && selection.column === column,
                onClick: () => choose(card ? target : null, target),
              },
              card ? element(Face, { card }) : suits[column],
            );
          }),
        ),
        element(
          "div",
          { className: "solitaire-row tableau" },
          game.tableau.map((pile, column) => {
            const target = { kind: "tableau", column };
            return element(
              "div",
              { key: column, className: "card-column" },
              !pile.length &&
                element("button", {
                  className: "playing-card card-empty" + (valid(target) ? " card-target" : ""),
                  "aria-label": column + 1 + "번 빈 열",
                  onClick: () => choose(null, target),
                }),
              pile.map((card, index) => {
                const isSelected =
                  selection?.kind === "tableau" &&
                  selection.column === column &&
                  selection.index <= index;
                const isTop = index === pile.length - 1;
                return element(
                  "button",

                  {
                    key: card.suit * 13 + card.rank,

                    className:
                      "playing-card " +
                      (card.up ? (red(card) ? "card-red" : "card-black") : "card-back") +
                      (isTop && valid(target) ? " card-target" : ""),

                    "aria-label": column + 1 + "번 열 " + (card.up ? name(card) : "뒤집힌 카드"),

                    "aria-pressed": isSelected,

                    disabled: !card.up,

                    onClick: () =>
                      choose({ kind: "tableau", column, index }, isTop ? target : void 0),
                  },

                  card.up
                    ? element(Face, { card })
                    : element("span", { className: "back-mark", "aria-hidden": "true" }, "✦"),
                );
              }),
            );
          }),
        ),
      ),
      element(
        "p",
        { className: "game-status", role: "status" },
        won ? "성공! 모든 카드를 정리했어요." : message || "솔리테어 · 한 장씩 뽑기",
      ),
    );
  }

  // ── 개인 콘텐츠와 앱 ──

  const apps = [
    { id: "paint", name: "그림판", color: "blue" },
    { id: "profile", name: "About Me", color: "green" },
    { id: "movies", name: "Movies", color: "purple" },
    { id: "playlist", name: "Playlist", color: "pink" },
    { id: "games", name: "Games", color: "blue" },
    { id: "books", name: "Books", color: "yellow" },
    { id: "photos", name: "Photos", color: "purple" },
    { id: "mines", name: "지뢰찾기", color: "mines-icon" },
    { id: "solitaire", name: "솔리테어", color: "cards-icon" },
  ];
  const interactiveAppIds = new Set(["paint", "mines", "solitaire"]);
  const desktopColumns = [
    { label: "자기소개 프로그램", apps: apps.filter((app) => !interactiveAppIds.has(app.id)) },
    {
      label: "상호작용 프로그램",
      apps: [
        ...apps.filter((app) => interactiveAppIds.has(app.id)),
        { id: "guide", name: "카피바라 길잡이", color: "capy" },
      ],
    },
  ];
  function useSavedList(key) {
    const [values, setValues] = useState(() => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
      } catch {
        return [];
      }
    });
    useEffect(() => {
      function sync(event) {
        if (event.detail.key === key) setValues(event.detail.values);
      }
      window.addEventListener("boot-list-change", sync);
      return () => window.removeEventListener("boot-list-change", sync);
    }, [key]);
    function toggle(id) {
      const next = values.includes(id) ? values.filter((item) => item !== id) : [...values, id];
      setValues(next);
      window.dispatchEvent(new CustomEvent("boot-list-change", { detail: { key, values: next } }));
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
    }
    return [values, toggle];
  }
  function Sample() {
    return element("span", { className: "sample" }, "편집 가능한 예시");
  }
  function Photo({ url, label }) {
    return element(
      "div",
      { className: "photo" },
      url
        ? element("img", { src: url, alt: label, loading: "lazy" })
        : element(Fragment, null, element(Image, { size: 27 }), element("span", null, "사진 자리")),
    );
  }
  function movieArt(movie) {
    return "assets/movies/" + movie.id + ".jpg";
  }
  const movieGenres = [...new Set(data.movies.flatMap((movie) => movie.genres))];
  const movieSeries = new Map();
  for (const movie of data.movies) {
    if (!movieSeries.has(movie.collection)) movieSeries.set(movie.collection, []);
    movieSeries.get(movie.collection).push(movie);
  }
  const shinChanCollection = "짱구는 못말려 극장판";
  const catalogMovies = data.movies.filter(
    (movie) =>
      movie.collection !== shinChanCollection || movie === movieSeries.get(shinChanCollection)[0],
  );
  function MovieHero({ onOpen }) {
    const [index, setIndex] = useState(0);
    const hero = useRef(null);
    useEffect(() => {
      const timer = setInterval(() => {
        if (!document.hidden && hero.current?.getClientRects().length) {
          setIndex((previous) => (previous + 1) % catalogMovies.length);
        }
      }, 5000);
      return () => clearInterval(timer);
    }, []);
    const movie = catalogMovies[index];
    return element(
      "header",
      { className: "film-hero", ref: hero },
      element(
        "div",
        { className: "film-slide", key: movie.id },
        element("div", {
          className: "film-backdrop",
          style: { backgroundImage: "url(" + movieArt(movie) + ")" },
        }),
        element(
          "div",
          { className: "film-intro" },
          element("small", null, movie.year + " · " + movie.genres.join(" · ")),
          element("h2", null, movie.title),
          element("p", null, movie.note),
          element("button", { onClick: (event) => onOpen(movie, event) }, "상세 정보"),
        ),
        element("img", { className: "film-cover", src: movieArt(movie), alt: "" }),
      ),
    );
  }
  function MovieDetail({ movie, onSelect, onClose }) {
    const [showAll, setShowAll] = useState(false);
    const section = useRef(null);
    const series = movieSeries.get(movie.collection);
    useLayoutEffect(() => {
      section.current.querySelector(".film-dismiss").focus({ preventScroll: true });
    }, []);
    return element(
      "div",
      {
        className: "film-overlay",
        onClick: (event) => {
          if (event.target === event.currentTarget) onClose();
        },
      },
      element(
        "section",
        {
          className: "film-detail",
          ref: section,
          role: "dialog",
          "aria-label": "영화 상세",
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              onClose();
            }
          },
        },
        element(
          "header",
          { className: "film-banner" },
          element("img", {
            src: movie.posterBanner ? movieArt(movie) : "assets/movie-stills/" + movie.id + ".webp",
            alt: "",
          }),
          element("h3", null, movie.title),
        ),
        element(
          "div",
          { className: "film-copy" },
          element("small", null, movie.year + " · " + movie.genres.join(" · ")),
          element("p", null, movie.note),
        ),
        element(
          "button",
          {
            className: "film-dismiss icon-button",
            "aria-label": "영화 상세 닫기",
            onClick: onClose,
          },
          element(X, { size: 17 }),
        ),
        series.length > 1 &&
          element(
            "footer",
            null,
            element("strong", null, movie.collection + " · " + series.length + "편"),
            element(
              "select",
              {
                "aria-label": "시리즈 작품 선택",
                value: showAll ? "all" : movie.id,
                onChange: (e) => {
                  const value = e.target.value;
                  setShowAll(value === "all");
                  if (value !== "all") onSelect(series.find((item) => item.id === value));
                },
              },
              series.map((item, i) =>
                element("option", { key: item.id, value: item.id }, i + 1 + "편 · " + item.title),
              ),
              element("option", { value: "all" }, "전체 작품 보기"),
            ),
            showAll &&
              element(
                "div",
                { className: "series-list" },
                series.map((item, i) =>
                  element(
                    "button",
                    {
                      key: item.id,
                      onClick: () => {
                        setShowAll(false);
                        onSelect(item);
                      },
                    },
                    i + 1 + "편 · " + item.title + " (" + item.year + ")",
                  ),
                ),
              ),
          ),
      ),
    );
  }
  function Movies() {
    const [query, setQuery] = useState(""),
      [genre, setGenre] = useState("");
    const [onlyFavorites, setOnlyFavorites] = useState(false),
      [detail, setDetail] = useState(null);
    const [favorites, toggle] = useSavedList("bootme-movie-favorites");
    const trigger = useRef(null);
    function openDetail(movie, event) {
      trigger.current = event.currentTarget;
      setDetail(movie);
    }
    useLayoutEffect(() => {
      if (!detail && trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
    }, [detail]);
    const clean = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const needle = clean(query);
    const visible = catalogMovies.filter(
      (movie) =>
        clean(movie.title + " " + movie.collection).includes(needle) &&
        (!genre || movie.genres.includes(genre)) &&
        (!onlyFavorites || favorites.includes(movie.id)),
    );
    return element(
      "div",
      { className: "cinema-shell" },
      element(
        "section",
        { className: "cinema-app cinema-catalog", inert: !!detail },
        element(MovieHero, { onOpen: openDetail }),
        element(
          "div",
          { className: "filters" },
          element(
            "label",
            { className: "search" },
            element(Search, { size: 17 }),
            element("input", {
              type: "search",
              value: query,
              placeholder: "영화 제목 검색",
              "aria-label": "영화 제목 검색",
              onChange: (e) => {
                setQuery(e.target.value);
                setDetail(null);
              },
            }),
          ),
          element(
            "select",
            {
              "aria-label": "장르 필터",
              value: genre,
              onChange: (e) => {
                setGenre(e.target.value);
                setDetail(null);
              },
            },
            element("option", { value: "" }, "전체 장르"),
            movieGenres.map((item) => element("option", { key: item }, item)),
          ),
          element(
            "button",
            {
              className: "filter-button",
              "aria-pressed": onlyFavorites,
              onClick: () => {
                setOnlyFavorites(!onlyFavorites);
                setDetail(null);
              },
            },
            element(Heart, { size: 16 }),
            " 즐겨찾기",
          ),
        ),
        element(
          "div",
          { className: "film-grid" },
          visible.map((movie) =>
            element(
              "article",
              { key: movie.id },
              element(
                "button",
                {
                  className: "film-card",
                  "aria-label": movie.title + " 상세 보기",
                  onClick: (event) => openDetail(movie, event),
                },
                element("img", {
                  src: movieArt(movie),
                  alt: "",
                  loading: "lazy",
                  decoding: "async",
                }),
                element("strong", null, movie.title),
              ),
              element(
                "div",
                { className: "movie-meta" },
                element("small", null, movie.year + " · " + movie.genres[0]),
                element(
                  "button",
                  {
                    className: "icon-button",
                    "aria-label": movie.title + " 즐겨찾기",
                    "aria-pressed": favorites.includes(movie.id),
                    onClick: () => toggle(movie.id),
                  },
                  element(Heart, {
                    size: 15,
                    fill: favorites.includes(movie.id) ? "currentColor" : "none",
                  }),
                ),
              ),
            ),
          ),
        ),
        !visible.length &&
          element("p", { role: "status", className: "empty" }, "조건에 맞는 영화가 없습니다."),
      ),
      detail &&
        element(MovieDetail, {
          key: detail.collection,
          movie: detail,
          onSelect: setDetail,
          onClose: () => setDetail(null),
        }),
    );
  }
  function AlbumShelf({ children, label }) {
    const shelf = useRef(null);
    useEffect(() => {
      const row = shelf.current;
      function scrollAcross(event) {
        if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
          return;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? row.clientWidth : 1;
        const limit = row.scrollWidth - row.clientWidth;
        const next = Math.min(limit, Math.max(0, row.scrollLeft + event.deltaY * unit));
        if (Math.abs(next - row.scrollLeft) < 0.5) return;
        event.preventDefault();
        row.scrollLeft = next;
      }
      row.addEventListener("wheel", scrollAcross, { passive: false });
      return () => row.removeEventListener("wheel", scrollAcross);
    }, []);
    return element(
      "div",
      { className: "music-covers album-shelf", ref: shelf, role: "group", "aria-label": label },
      children,
    );
  }
  const musicById = new Map(data.tracks.map((track) => [track.id, track]));
  function musicUrl(track) {
    return "https://www.youtube.com/watch?v=" + track.id;
  }
  function musicCover(track, lazy = true) {
    return element("img", {
      src: "https://i.ytimg.com/vi/" + track.id + "/hqdefault.jpg",
      alt: "",
      loading: lazy ? "lazy" : "eager",
      decoding: "async",
      onError: (e) => {
        const image = e.currentTarget;
        if (!image.src.endsWith("/assets/music/blue-fold.jpg"))
          image.src = "assets/music/blue-fold.jpg";
      },
    });
  }

  function shuffleMusic(tracks) {
    const songs = [...tracks];
    for (let i = songs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [songs[i], songs[j]] = [songs[j], songs[i]];
    }
    if (songs.length > 1 && songs.every((song, i) => song === tracks[i])) {
      [songs[0], songs[1]] = [songs[1], songs[0]];
    }
    return songs;
  }
  function Playlist() {
    const [view, setView] = useState("홈"),
      [query, setQuery] = useState("");
    const [category, setCategory] = useState(""),
      [artist, setArtist] = useState("");
    const [homeSongs, setHomeSongs] = useState(() => shuffleMusic(data.tracks));
    const [librarySongs, setLibrarySongs] = useState(data.tracks);
    const [selected, setSelected] = useState(homeSongs[0].id);
    const track = musicById.get(selected);
    const library = view === "보관함";
    const source = library ? librarySongs : homeSongs;
    const term = query.trim().toLocaleLowerCase();
    const filtered = source.filter(
      (item) =>
        (!category || item.moods?.includes(category)) &&
        (item.title + " " + item.artist).toLocaleLowerCase().includes(term),
    );
    const artists = new Map();
    for (const item of filtered) {
      if (!artists.has(item.artist)) artists.set(item.artist, []);
      artists.get(item.artist).push(item);
    }
    const songs = library && artist ? artists.get(artist) || [] : filtered;
    function shuffleVisibleSongs() {
      const visible = new Set(songs);
      const shuffled = shuffleMusic(songs);
      let next = 0;
      const reordered = source.map((song) => (visible.has(song) ? shuffled[next++] : song));
      if (library) setLibrarySongs(reordered);
      else setHomeSongs(reordered);
    }
    const genres = [
      ...new Set(["J-POP", "팝", "팝 록", "록", ...data.tracks.map((item) => item.genre)]),
    ];
    function songShelf(label, items) {
      const cards = items.map((item) =>
        element(
          "a",
          {
            key: item.id,
            href: musicUrl(item),
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-current": selected === item.id,
            onClick: () => setSelected(item.id),
          },
          musicCover(item),
          element("strong", null, item.title),
          element(
            "small",
            null,
            [item.artist, item.arrangement, item.duration].filter(Boolean).join(" · "),
          ),
        ),
      );
      if (category || (library && artist))
        return element(
          "div",
          { className: "music-covers song-grid", role: "group", "aria-label": label },
          cards,
        );
      return element(AlbumShelf, { key: [view, artist, label, query].join("|"), label }, cards);
    }
    function changeView(next) {
      setView(next);
      setArtist("");
      setQuery("");
      setCategory("");
    }
    function advance(delta) {
      if (!songs.length) return;
      const i = songs.findIndex((item) => item.id === selected);
      setSelected(
        songs[
          i < 0 ? (delta > 0 ? 0 : songs.length - 1) : (i + delta + songs.length) % songs.length
        ].id,
      );
    }
    function chip(tag) {
      return element(
        "button",
        {
          key: tag,
          "aria-pressed": category === tag,
          onClick: () => {
            if (tag) setCategory(tag);
            else changeView("홈");
          },
        },
        tag || "전체",
      );
    }
    return element(
      "section",
      { className: "music-app" },
      element(
        "aside",
        null,
        element("b", null, "Music"),
        ["홈", "보관함"].map((name) =>
          element(
            "button",
            { key: name, "aria-pressed": view === name, onClick: () => changeView(name) },
            name,
          ),
        ),
      ),
      element(
        "div",
        { className: "music-main" },
        element("input", {
          type: "search",
          "aria-label": "음악 검색",
          placeholder: "노래, 아티스트, 채널 검색",
          value: query,
          onChange: (e) => setQuery(e.target.value),
        }),
        !library &&
          element(
            "div",
            { className: "music-chips" },
            chip(""),
            element(
              "div",
              { className: "music-chip-group", role: "group", "aria-label": "분위기와 활동" },
              ["휴식", "집중", "운동", "산책", "드라이브", "밤에 듣기"].map(chip),
            ),
          ),
        element("h2", null, library ? artist || "보관함" : category || "전체"),
        library && !artist
          ? element(
              "div",
              { className: "music-artist-grid", "aria-label": "아티스트와 채널" },
              [...artists].map(([name, items]) =>
                element(
                  "button",
                  { key: name, onClick: () => setArtist(name) },
                  element(
                    "span",
                    { className: "music-avatar", "aria-hidden": true },
                    Array.from(name)[0],
                    musicAvatars[name] &&
                      element("img", {
                        src: musicAvatars[name],
                        alt: "",
                        loading: "lazy",
                        onError: (e) => {
                          e.currentTarget.hidden = true;
                        },
                      }),
                  ),
                  element("strong", null, name),
                  element("small", null, items.length + "곡"),
                ),
              ),
            )
          : songShelf(library ? "수록곡" : category || "전체", songs),
        !library &&
          !category &&
          genres.map((genre) => {
            const matches = songs.filter((item) => item.genre === genre);
            return matches.length
              ? element(
                  "section",
                  { key: genre, className: "music-genre-row" },
                  element("h2", null, genre),
                  songShelf(genre, matches),
                )
              : null;
          }),
        !songs.length && element("p", { role: "status" }, "조건에 맞는 곡이 없습니다."),
      ),
      element(
        "div",
        { className: "player" },
        element("div", { className: "cover" }, musicCover(track, false)),
        element(
          "div",
          { className: "player-main" },
          element("h3", null, track.title),
          element("p", null, track.artist + " · " + track.duration),
          element(
            "div",
            { className: "play-controls" },
            element(
              "button",
              {
                type: "button",
                "aria-label": "셔플",
                title: "셔플",
                disabled: songs.length < 2,
                onClick: shuffleVisibleSongs,
              },
              element(
                "svg",
                {
                  width: 20,
                  height: 20,
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: 2,
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  "aria-hidden": true,
                },
                element("path", {
                  d: "M3 6h2c2.8 0 4.2 2.2 5.4 4M3 18h2c5.4 0 6.7-12 12-12h4m-4-4 4 4-4 4M13.5 14c1.1 2 2.2 4 4.5 4h3m-4-4 4 4-4 4",
                }),
              ),
            ),
            element(
              "button",
              { "aria-label": "이전 곡", disabled: !songs.length, onClick: () => advance(-1) },
              element(SkipBack, { size: 20 }),
            ),
            element(
              "a",
              {
                href: musicUrl(track),
                target: "_blank",
                rel: "noopener noreferrer",
                "aria-label": "YouTube에서 재생",
              },
              element(Play, { size: 22 }),
            ),
            element(
              "button",
              { "aria-label": "다음 곡", disabled: !songs.length, onClick: () => advance(1) },
              element(SkipForward, { size: 20 }),
            ),
          ),
        ),
      ),
    );
  }
  function Bucket() {
    const [checked, toggle] = useSavedList("bootme-bucket");
    return element(
      Fragment,
      null,
      element(
        "div",
        { className: "app-heading" },
        element(Sample, null),
        element("h2", null, "버킷리스트"),
        element(
          "p",
          null,
          data.bucket.filter((item) => checked.includes(item.id)).length,
          " / ",
          data.bucket.length,
          " 완료",
        ),
      ),
      element(
        "div",
        { className: "notepad" },
        data.bucket.map((item) =>
          element(
            "label",
            { key: item.id },
            element("input", {
              type: "checkbox",
              checked: checked.includes(item.id),
              onChange: () => toggle(item.id),
            }),
            element("span", null, item.text),
          ),
        ),
      ),
    );
  }
  // ── 게임 라이브러리 · 서재 · 사진 앨범 ──
  const galleryImage = (name) =>
    name.startsWith("data:image/svg+xml;") ? name : "assets/gallery/" + name + ".jpg";

  const bookRows = [];
  for (let start = 0; start < libraryBooks.length; start += 4) {
    bookRows.push(libraryBooks.slice(start, start + 4));
  }
  function BookLibrary() {
    const [selected, setSelected] = useState(null);
    const trigger = useRef(null);
    const panel = useRef(null);
    const exitAnimation = useRef(null);
    const motif = (book) => "assets/books/" + (book.cover || book.art + ".png");
    useEffect(() => {
      if (selected) panel.current?.focus({ preventScroll: true });
    }, [selected]);
    function putBack() {
      if (exitAnimation.current) return;
      trigger.current?.focus({ preventScroll: true });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setSelected(null);
        return;
      }
      const animation = panel.current.animate(
        [{ opacity: 1 }, { opacity: 0, transform: "translateY(8px)" }],
        { duration: 180, fill: "both" },
      );
      exitAnimation.current = animation;
      animation.onfinish = () => {
        exitAnimation.current = null;
        setSelected(null);
      };
    }
    function choose(book, button) {
      if (book === selected) {
        putBack();
        return;
      }
      exitAnimation.current?.cancel();
      exitAnimation.current = null;
      trigger.current = button;
      setSelected(book);
    }
    return element(
      "section",
      {
        className: "book-library",
        onKeyDown: (event) => {
          if (selected && event.key === "Escape") {
            event.stopPropagation();
            putBack();
          }
        },
      },
      element(
        "div",
        { className: "book-scroll" },
        element(
          "header",
          null,
          element("h2", null, "나의 책장"),
          element("small", null, libraryBooks.length + "권"),
        ),
        bookRows.map((row) =>
          element(
            "div",
            { key: row[0].art, className: "book-shelf" },
            row.map((book) =>
              element(
                "button",
                {
                  key: book.art,
                  className: "book-cover",
                  "aria-label": book.title,
                  "aria-pressed": selected === book,
                  style: { "--cloth": book.color, "--ink": book.ink },
                  onClick: (event) => choose(book, event.currentTarget),
                },
                book.cover
                  ? element("img", { className: "printed-cover", src: motif(book), alt: "" })
                  : element(
                      Fragment,
                      null,
                      element("small", null, book.original),
                      element("strong", null, book.title),
                      element("img", { src: motif(book), alt: "" }),
                      element("span", null, book.author),
                    ),
              ),
            ),
          ),
        ),
        element("p", { className: "book-hint" }, "책을 선택하면 화면 하단에 소개가 표시됩니다."),
      ),
      selected
        ? element(
            "article",
            {
              ref: panel,
              key: selected.art,
              className: "book-panel",
              role: "dialog",
              tabIndex: -1,
              "aria-label": selected.title + " 책 소개",
              style: { "--cloth": selected.color },
            },
            element(
              "div",
              { className: "book-emblem" },
              element("img", { src: motif(selected), alt: "" }),
            ),
            element(
              "div",
              { className: "book-summary" },
              element(
                "small",
                null,
                selected.year ? selected.genre + "　·　" + selected.year : selected.genre,
              ),
              element(
                "div",
                { className: "book-byline" },
                element("h3", null, selected.title),
                element("span", null, selected.author),
              ),
              element("p", null, selected.note),
            ),
            element("button", { onClick: putBack }, element(Undo2, { size: 15 }), "책장에 넣기"),
          )
        : null,
    );
  }

  // ── 그림판: SVG 도구, 획 기록, 앨범 저장 ──
  const drawingStore = "bootme-paint-gallery";
  function savedDrawings() {
    try {
      const list = JSON.parse(localStorage.getItem(drawingStore) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }
  const paintIcons = {
    pencil: "m3 16 1 4 4-1L20 7l-4-4Z M14 5l4 4",
    brush: "M8 15 17 3q3-2 3 1l-7 12Z M8 15q-5-1-5 6 7 0 8-5",
    erase: "m3 13 10-10 8 8-9 9H9Z M8 8l8 8",
    select: "M3 4h17v15H3Z",
    line: "M3 20 20 3",
    rect: "M3 5h18v14H3Z",
    oval: "M21 12a9 7 0 1 1-18 0 9 7 0 1 1 18 0Z",
    triangle: "m12 3 10 17H2Z",
    save: "M4 3h14l3 3v15H3V3Z M7 3v7h9V3 M7 20v-7h10v7",
    undo: "M9 4 3 10l6 5 M4 10h10q7 0 6 9",
    redo: "m15 4 6 6-6 5 M20 10H10q-7 0-6 9",
    layers: "m12 3 10 5-10 5L2 8Z M2 12l10 5 10-5 M2 16l10 5 10-5",
    flip: "M12 2v20 M3 18l5-11v11Z M21 18 16 7v11Z",
  };
  function paintIcon(name) {
    return element(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: 19,
        height: 19,
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinejoin: "round",
        strokeLinecap: "round",
        "aria-hidden": true,
      },
      element("path", {
        d: paintIcons[name],
        strokeDasharray: name === "select" ? "3 2" : undefined,
      }),
    );
  }
  function paintPath(stroke, points = stroke.points) {
    const [x, y] = points[0],
      [u, v] = points.at(-1);
    switch (stroke.tool) {
      case "rect":
        return "M" + x + " " + y + "H" + u + "V" + v + "H" + x + "Z";
      case "triangle":
        return "M" + (x + u) / 2 + " " + y + "L" + u + " " + v + "H" + x + "Z";
      case "oval": {
        const rx = Math.abs(u - x) / 2,
          ry = Math.abs(v - y) / 2,
          cy = (y + v) / 2;
        return (
          "M" +
          x +
          " " +
          cy +
          "a" +
          rx +
          " " +
          ry +
          " 0 1 0 " +
          (u - x) +
          " 0a" +
          rx +
          " " +
          ry +
          " 0 1 0 " +
          (x - u) +
          " 0"
        );
      }
      case "line":
        return "M" + x + " " + y + "L" + u + " " + v;
      default:
        return (
          "M" +
          points.map((p) => p[0] + " " + p[1]).join("L") +
          (points.length === 1 ? "l.01 0" : "")
        );
    }
  }
  function Paint() {
    const [strokes, setStrokes] = useState([]),
      [undone, setUndone] = useState([]);
    const [draft, setDraft] = useState(null),
      [tool, setTool] = useState("brush"),
      [color, setColor] = useState("#191919");
    const [size, setSize] = useState(5),
      [opacity, setOpacity] = useState(100),
      [zoom, setZoom] = useState(100);
    const [menu, setMenu] = useState(""),
      [notice, setNotice] = useState(""),
      [layer, setLayer] = useState(0);
    const [playhead, setPlayhead] = useState(null);
    const svg = useRef(null),
      gesture = useRef(null),
      animation = useRef(0),
      sequence = useRef(0);
    useEffect(() => () => cancelAnimationFrame(animation.current), []);
    function stop() {
      cancelAnimationFrame(animation.current);
      setPlayhead(null);
    }
    function undo() {
      stop();
      if (strokes.length) {
        setUndone([...undone, strokes.at(-1)]);
        setStrokes(strokes.slice(0, -1));
      }
    }
    function redo() {
      stop();
      if (undone.length) {
        setStrokes([...strokes, undone.at(-1)]);
        setUndone(undone.slice(0, -1));
      }
    }
    function point(event) {
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        svg.current.getScreenCTM().inverse(),
      );
      return [
        Math.round(Math.max(0, Math.min(960, p.x))),
        Math.round(Math.max(0, Math.min(540, p.y))),
        performance.now(),
      ];
    }
    function begin(e) {
      if (e.button !== 0 || gesture.current) return;
      stop();
      setMenu("");
      setNotice("");
      if (tool === "select") {
        const hit = Number(e.target.getAttribute("data-stroke"));
        if (e.target.hasAttribute("data-stroke")) {
          const found = strokes.find((s) => s.id === hit);
          if (found) {
            setColor(found.color);
            setSize(found.size);
            setOpacity(found.opacity);
            setLayer(found.layer);
            setNotice("선의 색과 굵기를 선택했어요.");
          }
        }
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      const stroke = {
        id: ++sequence.current,
        tool,
        layer,
        color: tool === "erase" ? "#ffffff" : color,
        size: tool === "pencil" ? Math.min(3, size) : size,
        opacity,
        points: [point(e)],
      };
      gesture.current = { pointer: e.pointerId, stroke };
      setDraft(stroke);
    }
    function move(e, end = false) {
      const drag = gesture.current;
      if (!drag || drag.pointer !== e.pointerId) return;
      const p = point(e),
        last = drag.stroke.points.at(-1);
      if (p[0] !== last[0] || p[1] !== last[1]) drag.stroke.points.push(p);
      if (end) {
        gesture.current = null;
        setStrokes((old) => [...old, drag.stroke]);
        setDraft(null);
        setUndone([]);
      } else setDraft({ ...drag.stroke });
    }
    function replay() {
      stop();
      if (!strokes.length) return;
      const start = performance.now(),
        first = strokes[0].points[0][2],
        offsets = new Map();
      let t = 0,
        last = first;
      for (const s of strokes) {
        const points = s.points;
        t += Math.min(350, Math.max(0, points[0][2] - last));
        offsets.set(s.id, t - points[0][2]);
        t += points.at(-1)[2] - points[0][2];
        last = points.at(-1)[2];
      }
      function tick(now) {
        if (now - start > t + 150) {
          setPlayhead(null);
          return;
        }
        setPlayhead({ time: now - start, offsets });
        animation.current = requestAnimationFrame(tick);
      }
      tick(start);
    }
    function imageUrl() {
      const image = svg.current.cloneNode(true);
      image.removeAttribute("class");
      image.removeAttribute("style");
      return (
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(image))
      );
    }
    function save() {
      if (playhead) {
        setNotice("재생이 끝나면 저장할 수 있어요.");
        return;
      }
      try {
        const pictures = savedDrawings();
        const nextNumber =
          pictures.reduce(
            (max, drawing) => Math.max(max, Number(/^내 그림 (\d+)$/.exec(drawing.name)?.[1]) || 0),
            0,
          ) + 1;
        pictures.unshift({ src: imageUrl(), name: "내 그림 " + nextNumber });
        localStorage.setItem(drawingStore, JSON.stringify(pictures));
        window.dispatchEvent(new Event(drawingStore));
        setNotice("Photos의 내 그림 앨범에 저장했어요.");
      } catch {
        setNotice("저장 공간이 부족해요. 파일 메뉴에서 SVG를 내려받을 수 있어요.");
      }
    }
    function download() {
      if (playhead) {
        setNotice("재생이 끝나면 내려받을 수 있어요.");
        return;
      }
      const a = document.createElement("a");
      a.href = imageUrl();
      a.download = "BOOT-ME-그림.svg";
      a.click();
    }
    function iconButton(label, icon, action, pressed, disabled = false) {
      return element(
        "button",
        {
          key: label,
          title: label,
          "aria-label": label,
          "aria-pressed": pressed,
          disabled,
          onClick: action,
        },
        paintIcon(icon),
      );
    }
    function group(title, ...controls) {
      return element(
        "div",
        { className: "paint-group" },
        element("div", { className: "paint-group-tools" }, ...controls),
        element("small", null, title),
      );
    }
    const palette = [
      "#191919",
      "#777777",
      "#741526",
      "#ef3038",
      "#ff851e",
      "#ffdb12",
      "#38ae50",
      "#14a8ce",
      "#3556c3",
      "#9647a4",
      "#ffffff",
      "#c4c4c4",
      "#a96543",
      "#ffb8cd",
      "#ffc839",
      "#eddf9b",
      "#bee396",
      "#9cdde9",
      "#849bb8",
      "#cabede",
    ];
    const commands = {
      파일: [
        ["Photos에 저장", save],
        ["SVG 다운로드", download],
      ],
      편집: [
        ["실행 취소", undo],
        ["다시 실행", redo],
        ["획 다시 그리기", replay],
      ],
      보기: [
        ["화면에 맞추기", () => setZoom(100)],
        ["확대", () => setZoom(Math.min(200, zoom + 25))],
        ["축소", () => setZoom(Math.max(50, zoom - 25))],
      ],
      레이어: [
        ["아래 레이어", () => setLayer(0)],
        ["위 레이어", () => setLayer(1)],
      ],
    };
    function menuButton(label) {
      return element(
        "span",
        { key: label, className: "paint-menu" },
        element(
          "button",
          { "aria-expanded": menu === label, onClick: () => setMenu(menu === label ? "" : label) },
          label === "레이어" ? paintIcon("layers") : label,
        ),
        menu === label &&
          element(
            "span",
            { className: "paint-options" },
            commands[label].map(([name, action]) =>
              element(
                "button",
                {
                  key: name,
                  onClick: () => {
                    setMenu("");
                    action();
                  },
                },
                name,
              ),
            ),
          ),
      );
    }
    function draw(s) {
      const pts = playhead
        ? s.points.filter((p) => p[2] + playhead.offsets.get(s.id) <= playhead.time)
        : s.points;
      if (!pts.length) return null;
      return element("path", {
        key: s.id,
        "data-stroke": s.id,
        d: paintPath(s, pts),
        fill: "none",
        stroke: s.color,
        strokeWidth: s.size,
        strokeOpacity: s.opacity / 100,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      });
    }
    const maskPrefix = useId();
    function drawLayer(layerNumber) {
      let marks = [];
      for (const stroke of all.filter((s) => s.layer === layerNumber)) {
        const mark = draw(stroke);
        if (!mark) continue;
        if (stroke.tool !== "erase") {
          marks.push(mark);
          continue;
        }
        const maskId = maskPrefix + "-erase-" + stroke.id;
        const cut = element("path", { ...mark.props, stroke: "black" });
        marks = [
          element(
            "g",
            { key: stroke.id },
            element(
              "defs",
              null,
              element(
                "mask",
                { id: maskId, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 960, height: 540 },
                element("rect", { width: 960, height: 540, fill: "white" }),
                cut,
              ),
            ),
            element("g", { mask: "url(#" + maskId + ")" }, marks),
          ),
        ];
      }
      return element("g", { key: layerNumber }, marks);
    }
    const all = draft ? [...strokes, draft] : strokes;
    return element(
      "section",
      {
        className: "paint-app",
        onKeyDown: (e) => {
          if (e.key === "Escape" && menu) {
            e.stopPropagation();
            setMenu("");
          }
          if ((e.ctrlKey || e.metaKey) && ["z", "y", "s"].includes(e.key.toLowerCase())) {
            e.preventDefault();
            if (e.key.toLowerCase() === "s") save();
            else if (e.key.toLowerCase() === "y" || e.shiftKey) redo();
            else undo();
          }
        },
      },
      element(
        "nav",
        { className: "paint-menubar" },
        ["파일", "편집", "보기"].map(menuButton),
        iconButton("그림 저장", "save", save, undefined, !strokes.length || !!playhead),
        iconButton("실행 취소", "undo", undo, undefined, !strokes.length),
        iconButton("다시 실행", "redo", redo, undefined, !undone.length),
      ),
      element(
        "div",
        { className: "paint-ribbon" },
        group(
          "선택",
          iconButton("선 속성 선택", "select", () => setTool("select"), tool === "select"),
        ),
        group(
          "도구",
          ...Object.entries({ pencil: "연필", erase: "지우개" }).map(([id, label]) =>
            iconButton(label, id, () => setTool(id), tool === id),
          ),
        ),
        group(
          "브러시",
          iconButton("브러시", "brush", () => setTool("brush"), tool === "brush"),
        ),
        group(
          "도형",
          ...Object.entries({ line: "직선", rect: "사각형", oval: "타원", triangle: "삼각형" }).map(
            ([id, label]) => iconButton(label, id, () => setTool(id), tool === id),
          ),
        ),
        group(
          "색",
          element(
            "label",
            { className: "paint-color", title: "사용자 지정 색" },
            element("input", {
              type: "color",
              value: color,
              "aria-label": "사용자 지정 색",
              onChange: (e) => setColor(e.target.value),
            }),
          ),
          element(
            "div",
            { className: "paint-palette" },
            palette.map((c) =>
              element("button", {
                key: c,
                title: c,
                "aria-label": "색 " + c,
                "aria-pressed": c === color,
                style: { background: c },
                onClick: () => setColor(c),
              }),
            ),
          ),
        ),
        group("레이어", menuButton("레이어")),
      ),
      element(
        "div",
        { className: "paint-stage", onPointerDown: () => setMenu("") },
        element(
          "aside",
          { "aria-label": "그리기 설정" },
          element(
            "label",
            { title: "선 굵기" },
            element(
              "svg",
              {
                viewBox: "0 0 20 20",
                fill: "none",
                stroke: "currentColor",
                strokeLinecap: "round",
                "aria-hidden": true,
              },
              [0, 1, 2].map((i) =>
                element("path", {
                  key: i,
                  d:
                    "M2 " +
                    (4 + i * 4) +
                    " C8 " +
                    (3 + i * 4) +
                    " 12 " +
                    (8 + i * 4) +
                    " 18 " +
                    (7 + i * 4),
                  strokeWidth: 1 + i * 0.6,
                }),
              ),
            ),
            element("input", {
              type: "range",
              min: 1,
              max: 40,
              value: size,
              "aria-label": "굵기",
              onChange: (e) => setSize(+e.target.value),
            }),
          ),
          element(
            "label",
            { title: "불투명도" },
            element(
              "svg",
              { viewBox: "0 0 20 20", "aria-hidden": true },
              element("path", {
                d: "M10 1.5C8 4 3 9.4 3 12a7 7 0 0 0 14 0C17 9.4 12 4 10 1.5Z",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: 1.5,
              }),
              element("path", { d: "M3 12h14a7 7 0 0 1-14 0Z", fill: "currentColor" }),
            ),
            element("input", {
              type: "range",
              min: 5,
              max: 100,
              value: opacity,
              "aria-label": "불투명도",
              "aria-valuetext": opacity + "%",
              onChange: (e) => setOpacity(+e.target.value),
            }),
          ),
        ),
        element(
          "div",
          { className: "paint-scroll" },
          element(
            "svg",
            {
              ref: svg,
              className: "paint-paper",
              viewBox: "0 0 960 540",
              width: 960,
              height: 540,
              style: { width: zoom + "%" },
              role: "img",
              "aria-label": "그림 캔버스",
              onPointerDown: begin,
              onPointerMove: (e) => move(e),
              onPointerUp: (e) => move(e, true),
              onPointerCancel: () => {
                gesture.current = null;
                setDraft(null);
              },
            },
            element("rect", { width: 960, height: 540, fill: "#fff" }),
            [0, 1].map(drawLayer),
          ),
        ),
      ),
      element(
        "footer",
        { className: "paint-status" },
        element("span", null, "960 × 540px"),
        element("span", { role: "status" }, notice),
        element(
          "button",
          { disabled: !strokes.length, onClick: playhead ? stop : replay },
          playhead ? "재생 중지" : "▷ 다시 그리기",
        ),
        element(
          "label",
          null,
          zoom + "% ",
          element("input", {
            type: "range",
            min: 50,
            max: 200,
            step: 5,
            value: zoom,
            "aria-label": "그림 확대",
            onChange: (e) => setZoom(+e.target.value),
          }),
        ),
      ),
    );
  }

  const wallpaperStore = "bootme-desktop-wallpaper";
  function readWallpaper() {
    try {
      const selection = JSON.parse(localStorage.getItem(wallpaperStore));
      if (selection?.drawing)
        return savedDrawings().find((d) => d.name === selection.drawing)?.src || "";
      if (albums.some((album) => album.photos.some(([id]) => id === selection?.photo)))
        return galleryImage(selection.photo);
    } catch {
      /* Use the original desktop background when storage is unavailable. */
    }
    return "";
  }
  function DrawingDeleteDialog({ name, onCancel, onDelete }) {
    const title = useId(),
      message = useId();
    const cancel = useRef(null);
    useLayoutEffect(() => {
      cancel.current.focus({ preventScroll: true });
    }, []);
    return element(
      "div",
      { className: "photo-confirm-layer" },
      element(
        "section",
        {
          className: "photo-confirm",
          role: "alertdialog",
          "aria-modal": true,
          "aria-labelledby": title,
          "aria-describedby": message,
          onKeyDown: (e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            }
            if (e.key === "Tab") {
              e.preventDefault();
              const buttons = e.currentTarget.querySelectorAll("button");
              (document.activeElement === buttons[0] ? buttons[1] : buttons[0]).focus();
            }
          },
        },
        element(
          "div",
          { className: "photo-confirm-content" },
          element("h3", { id: title }, "그림을 삭제할까요?"),
          element("p", { id: message }, "‘" + name + "’을 내 그림에서 삭제합니다."),
        ),
        element(
          "footer",
          null,
          element("button", { type: "button", onClick: onDelete }, "삭제"),
          element("button", { ref: cancel, type: "button", onClick: onCancel }, "취소"),
        ),
      ),
    );
  }

  function PhotoAlbums({ applyWallpaper }) {
    const settings = useRef(null);
    const [notice, setNotice] = useState("");
    useEffect(() => {
      const closeOutside = (e) => {
        if (settings.current && !settings.current.contains(e.target)) settings.current.open = false;
      };
      document.addEventListener("pointerdown", closeOutside);
      return () => document.removeEventListener("pointerdown", closeOutside);
    }, []);
    const [drawings, setDrawings] = useState(savedDrawings);
    useEffect(() => {
      const refresh = () => setDrawings(savedDrawings());
      window.addEventListener(drawingStore, refresh);
      return () => window.removeEventListener(drawingStore, refresh);
    }, []);
    const drawingAlbum = { title: "내 그림", photos: drawings.map((d) => [d.src, d.name]) };
    const collections = drawings.length ? [drawingAlbum, ...albums] : albums;
    const [album, setAlbum] = useState(null),
      [photo, setPhoto] = useState(null);
    const [pending, setPending] = useState(null);
    const confirming = !!photo && pending === photo;
    const restoreMenuFocus = useRef(false);
    useLayoutEffect(() => {
      if (!confirming && restoreMenuFocus.current) {
        settings.current?.querySelector("summary")?.focus({ preventScroll: true });
        restoreMenuFocus.current = false;
      }
    }, [confirming]);
    function cancelDeletion() {
      restoreMenuFocus.current = true;
      setPending(null);
    }
    const root = useRef(null),
      body = useRef(null),
      transition = useRef(null);
    const scroll = useRef({ albums: 0, photos: 0 }),
      ratio = useRef(1);
    const photos = album?.title === "내 그림" ? drawingAlbum.photos : album?.photos;
    const slideDirection = useRef(null);
    function stepPhoto(offset) {
      const index = photos.findIndex(([src, name]) => src === photo[0] && name === photo[1]);
      slideDirection.current = offset < 0 ? "previous" : "next";
      setNotice("");
      if (settings.current) settings.current.open = false;
      setPhoto(photos[(index + offset + photos.length) % photos.length]);
    }
    function slideButton(offset, label) {
      return element(
        "button",
        {
          type: "button",
          className: "photo-step " + (offset < 0 ? "previous" : "next"),
          "aria-label": label,
          onClick: () => stepPhoto(offset),
        },
        element(
          "svg",
          { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
          element("path", {
            d: offset < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7",
            stroke: "currentColor",
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round",
          }),
        ),
      );
    }
    useEffect(() => {
      if (album?.title !== "내 그림") return;
      if (!drawings.length) setAlbum(null);
      if (
        photo &&
        !drawings.some((drawing) => drawing.name === photo[1] && drawing.src === photo[0])
      ) {
        setPhoto(null);
        setNotice("");
      }
    }, [album, photo, drawings]);
    function deleteDrawing() {
      if (album?.title !== "내 그림" || !photo) return;
      const [src, name] = photo;
      if (!confirming) return;
      setPending(null);
      try {
        const pictures = savedDrawings();
        const index = pictures.findIndex((drawing) => drawing.name === name && drawing.src === src);
        if (index >= 0) {
          pictures.splice(index, 1);
          localStorage.setItem(drawingStore, JSON.stringify(pictures));
        }
        window.dispatchEvent(new CustomEvent(drawingStore, { detail: { deleted: name } }));
        setPhoto(null);
        setNotice("");
        if (!pictures.length) setAlbum(null);
      } catch {
        settings.current.open = false;
        setNotice("그림을 삭제하지 못했습니다. 다시 시도해 주세요.");
      }
    }
    function capture(image, target, scrollTop = 0) {
      if (!image) return;
      transition.current = {
        image: image.cloneNode(),
        from: image.getBoundingClientRect(),
        target,
        scrollTop,
      };
    }
    function openAlbum(item, button) {
      scroll.current.albums = body.current.scrollTop;
      capture(button.querySelector("img"), ".photo-mosaic img");
      setAlbum(item);
    }
    function openPhoto(item, button) {
      slideDirection.current = null;
      const image = button.querySelector("img");
      scroll.current.photos = body.current.scrollTop;
      ratio.current = image.naturalWidth / (image.naturalHeight || 1) || 1;
      capture(image, ".photo-large");
      setPhoto(item);
    }
    function back() {
      if (photo) {
        capture(
          root.current.querySelector(".photo-large"),
          '[data-photo="' + CSS.escape(photo[1]) + '"] img',
          scroll.current.photos,
        );
        setNotice("");
        setPhoto(null);
      } else {
        capture(
          root.current.querySelector(".photo-mosaic img"),
          '[data-album="' + CSS.escape(album.title) + '"] img',
          scroll.current.albums,
        );
        setAlbum(null);
      }
    }
    useLayoutEffect(() => {
      const move = transition.current;
      transition.current = null;
      if (!move) return;
      body.current.scrollTop = move.scrollTop;
      const target = root.current.querySelector(move.target);
      if (!target) return;
      (target.closest("button") || root.current.querySelector("header > button"))?.focus({
        preventScroll: true,
      });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frame = root.current.getBoundingClientRect(),
        to = target.getBoundingClientRect();
      if (!to.width || !to.height) return;
      const flight = move.image;
      flight.className = "photo-flight";
      flight.alt = "";
      flight.setAttribute("aria-hidden", "true");
      root.current.append(flight);
      const bounds = (box) => ({
        left: box.left - frame.left + "px",
        top: box.top - frame.top + "px",
        width: box.width + "px",
        height: box.height + "px",
      });
      target.style.visibility = "hidden";
      const animation = flight.animate([bounds(move.from), bounds(to)], {
        duration: 620,
        easing: "cubic-bezier(.22,.7,.2,1)",
        fill: "both",
      });
      const finish = () => {
        target.style.visibility = "";
        flight.remove();
      };
      animation.onfinish = finish;
      return () => {
        animation.cancel();
        finish();
      };
    }, [album, photo]);
    return element(
      "section",
      { className: "photo-albums", ref: root },
      confirming &&
        element(DrawingDeleteDialog, {
          name: photo[1],
          onCancel: cancelDeletion,
          onDelete: deleteDrawing,
        }),
      element(
        "header",
        { inert: confirming },
        album && element("button", { onClick: back, "aria-label": "뒤로" }, "←"),
        element("h2", null, album ? album.title : "내 앨범"),
        !photo && element("small", null, album ? photos.length + "장" : collections.length + "개"),
        photo &&
          element(
            "details",
            {
              className: "photo-settings",
              ref: settings,
              onKeyDown: (e) => {
                if (e.key === "Escape" && settings.current.open) {
                  e.stopPropagation();
                  e.preventDefault();
                  settings.current.open = false;
                  settings.current.querySelector("summary").focus();
                }
              },
            },
            element("summary", { "aria-label": "사진 설정", title: "사진 설정" }, "⋯"),
            element(
              "div",
              { className: "photo-settings-panel" },
              element(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    const saved = applyWallpaper(photo, album.title === "내 그림");
                    setNotice(
                      saved
                        ? "바탕화면으로 설정했습니다."
                        : "현재 바탕화면에 적용했습니다. 브라우저에 저장할 수 없습니다.",
                    );
                    settings.current.open = false;
                    settings.current.querySelector("summary").focus();
                  },
                },
                "바탕화면으로 설정",
              ),
              album.title === "내 그림" &&
                element(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      settings.current.open = false;
                      setPending(photo);
                    },
                  },
                  "삭제",
                ),
            ),
          ),
      ),
      photo && notice && element("p", { className: "wallpaper-notice", role: "status" }, notice),
      element(
        "div",
        { className: "photo-gallery-body", ref: body, inert: confirming },
        photo
          ? element(
              "div",
              { className: "photo-viewer", style: { "--ratio": ratio.current } },
              element("img", {
                key: photo[1],
                className: "photo-large",
                "data-slide": slideDirection.current,
                src: galleryImage(photo[0]),
                alt: photo[1],
                onLoad: (e) => {
                  const image = e.currentTarget;
                  if (image.naturalHeight)
                    image.parentNode.style.setProperty(
                      "--ratio",
                      image.naturalWidth / image.naturalHeight,
                    );
                },
              }),
              photos.length > 1 && slideButton(-1, "이전 사진"),
              photos.length > 1 && slideButton(1, "다음 사진"),
            )
          : album
            ? element(
                "div",
                { className: "photo-mosaic" },
                photos.map((item) =>
                  element(
                    "button",
                    {
                      key: item[1],
                      className: "photo-tile",
                      "data-photo": item[1],
                      "aria-label": item[1],
                      onClick: (e) => openPhoto(item, e.currentTarget),
                    },
                    element("img", { src: galleryImage(item[0]), alt: "" }),
                  ),
                ),
              )
            : element(
                "div",
                { className: "album-grid" },
                collections.map((item) =>
                  element(
                    "button",
                    {
                      key: item.title,
                      className: "photo-tile",
                      "data-album": item.title,
                      onClick: (e) => openAlbum(item, e.currentTarget),
                    },
                    element("img", { src: galleryImage(item.photos[0][0]), alt: "" }),
                    element(
                      "span",
                      { className: "tile-caption" },
                      item.title,
                      element("small", null, item.photos.length + "장"),
                    ),
                  ),
                ),
              ),
      ),
    );
  }

  function GameLibrary() {
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(gameEntries[0]?.id);
    const [expanded, setExpanded] = useState(false);
    const [favorites, toggleFavorite] = useSavedList("bootme-library-favorites");
    const panelId = useId();
    const games = gameEntries.filter((game) =>
      (game.title + " " + game.alias).toLowerCase().includes(query.trim().toLowerCase()),
    );
    const game = games.find((entry) => entry.id === selectedId) || games[0];
    const metadata = game && [
      ["개발사", game.developer],
      ["배급사", game.publisher],
      [game.releaseLabel || "Steam 출시일", game.releaseDate],
      ["장르", game.genre],
      ["한국어", game.korean],
    ];
    return element(
      "section",
      { className: "game-library" },
      element(
        "aside",
        null,
        element(
          "label",
          { className: "game-search" },
          element(Search, { size: 16 }),
          element("input", {
            type: "search",
            placeholder: "게임 검색",
            "aria-label": "게임 검색",
            value: query,
            onChange: (e) => {
              setQuery(e.target.value);
              setExpanded(false);
            },
          }),
        ),
        element("div", { className: "game-count" }, "전체 게임 (" + gameEntries.length + ")"),
        games.map((entry) =>
          element(
            "button",
            {
              key: entry.id,
              "aria-pressed": entry.id === game?.id,
              onClick: () => {
                setSelectedId(entry.id);
                setExpanded(false);
              },
            },
            element("img", { src: entry.icon, alt: "" }),
            element("span", { title: entry.title }, entry.title),
          ),
        ),
      ),
      element(
        "div",
        { className: "game-feature" },
        element(
          "div",
          { className: "game-banner" },
          game
            ? element(
                Fragment,
                null,
                game.banner && element("img", { src: game.banner, alt: "" }),
                game.logo
                  ? element("img", { className: "game-logo", src: game.logo, alt: game.title })
                  : element("h2", null, game.title),
              )
            : element(
                "p",
                { className: "empty-library", role: "status" },
                gameEntries.length ? "검색 결과가 없습니다." : "아직 등록된 게임이 없습니다.",
              ),
        ),
        game &&
          expanded &&
          element(
            "section",
            { className: "game-info", id: panelId, "aria-label": "게임 설명" },
            game.cover && element("img", { src: game.cover, alt: game.title + " 표지" }),
            element("p", null, game.description),
            element(
              "dl",
              null,
              metadata
                .filter(([, value]) => value)
                .map(([label, value]) =>
                  element(
                    Fragment,
                    { key: label },
                    element("dt", null, label),
                    element("dd", null, value),
                  ),
                ),
            ),
            element(
              "ul",
              null,
              game.features?.map((feature) => element("li", { key: feature }, feature)),
            ),
          ),
        element(
          "div",
          { className: "game-strip" },
          game?.playTime &&
            element(
              "div",
              { className: "game-stat" },
              element("small", null, "플레이 시간"),
              game.playTime,
            ),
          element(
            "div",
            { className: "game-actions" },
            element(
              "button",
              {
                disabled: !game,
                "aria-label": "게임 정보",
                "aria-expanded": expanded,
                "aria-controls": expanded ? panelId : undefined,
                onClick: () => setExpanded(!expanded),
              },
              "ⓘ",
            ),
            element(
              "button",
              {
                disabled: !game,
                "aria-label": "즐겨찾기",
                "aria-pressed": favorites.includes(game?.id),
                onClick: () => toggleFavorite(game.id),
              },
              element(Heart, {
                size: 16,
                fill: favorites.includes(game?.id) ? "currentColor" : "none",
              }),
            ),
          ),
        ),
      ),
    );
  }

  function AppContent({ id, volume, launch, applyWallpaper }) {
    const { profile } = data;
    switch (id) {
      case "paint":
        return element(Paint);
      case "games":
        return element(GameLibrary);
      case "books":
        return element(BookLibrary);
      case "photos":
        return element(PhotoAlbums, { applyWallpaper });
      case "profile":
        return element(
          Fragment,
          null,
          element(
            "div",
            { className: "profile-hero" },
            element(
              "span",
              { className: "avatar" },
              element("img", { src: "assets/jaebeom-profile.png", alt: "이재범 프로필 사진" }),
            ),
            element(
              "div",
              null,
              element("h2", null, profile.name),
              element("p", null, profile.intro),
            ),
          ),
          element(
            "dl",
            { className: "profile-info" },
            profile.details.map(([label, value]) =>
              element(
                Fragment,
                { key: label },
                element("dt", null, label),
                element("dd", null, value),
              ),
            ),
            element("dt", null, "나다운 순간"),
            element("dd", null, profile.story),
          ),
        );
      case "favorites":
        return element(
          Fragment,
          null,
          element(
            "div",
            { className: "app-heading" },
            element(Sample, null),
            element("h2", null, "좋아하는 것들"),
          ),
          element(
            "div",
            { className: "favorites-grid" },
            data.favorites.map((item) =>
              element(
                "article",
                { key: item.label },
                element("span", { className: "swatch", style: { background: item.color } }),
                element(
                  "div",
                  null,
                  element("small", null, item.label),
                  element("h3", null, item.value),
                ),
              ),
            ),
          ),
        );
      case "hobbies":
        return element(
          Fragment,
          null,
          element(
            "div",
            { className: "app-heading" },
            element(Sample, null),
            element("h2", null, "취미 폴더"),
          ),
          element(
            "div",
            { className: "hobbies-grid" },
            data.hobbies.map((item) =>
              element(
                "article",
                { key: item.title },
                element(Photo, { url: item.image, label: item.title }),
                element("h3", null, item.title),
                element("p", null, item.note),
              ),
            ),
          ),
        );
      case "movies":
        return element(Movies, null);
      case "playlist":
        return element(Playlist, { volume });
      case "daily":
        return element(
          Fragment,
          null,
          element(
            "div",
            { className: "app-heading" },
            element(Sample, null),
            element("h2", null, "하루의 기록"),
          ),
          element(
            "div",
            { className: "timeline" },
            data.daily.map((item) =>
              element(
                "article",
                { key: item.time },
                element("time", null, item.time),
                element(
                  "div",
                  null,
                  element("h3", null, item.title),
                  element("p", null, item.note),
                ),
                element(Photo, { url: item.image, label: item.title }),
              ),
            ),
          ),
        );
      case "bucket":
        return element(Bucket, null);
      case "mines":
        return element(Mines, null);
      case "solitaire":
        return element(Solitaire, null);
    }
  }

  // ── 바탕화면 아이콘 ──

  function AppGlyph({ id }) {
    const uid = useId();
    const colors = {
      paint: ["#6bd8ff", "#1978be"],
      games: ["#aaa5ff", "#4f49b7"],
      books: ["#ffc394", "#bc592f"],
      photos: ["#aeedff", "#3483cc"],

      profile: ["#60daff", "#1260bc"],

      favorites: ["#ff9097", "#cc2554"],

      hobbies: ["#ffe778", "#eaa213"],

      movies: ["#ae87fa", "#6540b0"],

      playlist: ["#ff9778", "#d73773"],

      daily: ["#59cbff", "#1470cd"],

      bucket: ["#45daca", "#00828c"],

      mines: ["#687888", "#253545"],

      solitaire: ["#40b8ef", "#185cbf"],
    };
    const fill = "url(#" + uid + ")";
    const shape = {
      paint: element(
        Fragment,
        null,
        element("path", {
          fill,
          d: "M20 3C9 3 2 11 3 22s10 16 18 14c5-1 2-5 2-7 0-4 4-4 7-4 13-1 8-22-10-22Z",
        }),
        ["#ffcb32", "#fd7354", "#a57adf", "#62e1a2"].map((c, i) =>
          element("circle", {
            key: c,
            fill: c,
            cx: [10, 15, 23, 30][i],
            cy: [18, 10, 9, 15][i],
            r: 3,
          }),
        ),
        element("path", { d: "m15 29 15-15 2 2-14 17-5 2Z", fill: "#f0c38b" }),
      ),
      games: element(
        Fragment,
        null,
        element("path", {
          d: "M10 11q10-4 20 0 5 2 8 17 1 7-5 6l-8-7H15l-8 7q-6 2-5-5 3-16 8-18Z",
          fill,
        }),
        element("path", { d: "M9 18h8m-4-4v8", stroke: "white", strokeWidth: 2.5 }),
        element("circle", { cx: 28, cy: 17, r: 2, fill: "#fff" }),
        element("circle", { cx: 32, cy: 21, r: 2, fill: "#fec" }),
      ),
      books: element(
        Fragment,
        null,
        element("path", { d: "M5 8q8-3 15 2 8-5 15-2v24q-8-2-15 2-7-4-15-2Z", fill }),
        element("path", {
          d: "M20 11v19m-12-17q5-1 9 2m6 0q5-3 9-2",
          stroke: "#ffedce",
          strokeWidth: 2,
          fill: "none",
        }),
      ),
      photos: element(
        Fragment,
        null,
        element("rect", { x: 3, y: 6, width: 34, height: 28, rx: 5, fill }),
        element("circle", { cx: 27, cy: 14, r: 4, fill: "#ffe1a1" }),
        element("path", { d: "m5 29 9-11 8 7 5-5 8 9v3H5Z", fill: "#1d6988" }),
      ),

      profile: element(
        Fragment,
        null,
        element("path", { d: "M8 34c0-7 5-11 12-11s12 4 12 11q-12 6-24 0", fill }),
        element("circle", { cx: "20", cy: "13", r: "8", fill }),
      ),

      favorites: element("path", { d: "M20 35 5 21C-2 10 10 0 20 10 30 0 42 10 35 21Z", fill }),

      hobbies: element(
        Fragment,
        null,
        element("path", { d: "M3 9q0-3 3-3h10l4 4h14q3 0 3 4v17H3Z", fill: "#d98b0c" }),
        element("path", { d: "M4 14h32v17H4z", fill: "#fff3af" }),
        element("path", { d: "M2 17q0-2 3-2h13l4-3h13q3 0 3 3l-2 17q0 2-3 2H6q-3 0-3-3Z", fill }),
      ),

      movies: element(
        Fragment,
        null,
        element("rect", { x: "3", y: "11", width: "34", height: "23", rx: "4", fill }),
        element("path", { d: "m3 9 32-6 2 7-33 6Z", fill: "#454367" }),
        element("path", { d: "m9 9 4 4m5-6 4 4m5-6 4 4", stroke: "white", strokeWidth: "3" }),
        element("path", { d: "m17 18 9 5-9 5Z", fill: "white" }),
      ),

      playlist: element(
        Fragment,
        null,
        element("circle", { cx: "20", cy: "20", r: "17", fill }),
        element("path", {
          d: "M16 27V13l13-3v14",
          stroke: "white",
          strokeWidth: "3",
          fill: "none",
        }),
        element(
          "g",
          { fill: "white" },
          element("ellipse", { cx: "13.5", cy: "27", rx: "4", ry: "3" }),
          element("ellipse", { cx: "26", cy: "24", rx: "4", ry: "3" }),
        ),
      ),

      daily: element(
        Fragment,
        null,
        element("rect", { x: "4", y: "7", width: "32", height: "28", rx: "4", fill: "#e1f3ff" }),
        element("path", { d: "M4 11q0-5 5-5h22q5 0 5 5v6H4Z", fill }),
        element("path", {
          d: "M10 23h5m3 0h5m3 0h5m-21 6h5m3 0h5",
          stroke: "#4286bd",
          strokeWidth: "3",
        }),
      ),

      bucket: element(
        Fragment,
        null,
        element("path", { d: "M6 17 16 27 34 7l5 5-23 25L1 22Z", fill }),
      ),

      mines: element(
        Fragment,
        null,
        element("path", {
          d: "m24 13 3-5q3-4 6-1",
          fill: "none",
          stroke: "#916643",
          strokeWidth: "3",
        }),
        element("path", { d: "m34 2 1.5 3L39 6l-3 2-1 4-2-4-3-1 3-2Z", fill: "#ffb32c" }),
        element("circle", { cx: "18", cy: "24", r: "13", fill }),
        element("path", {
          d: "M10 21q1-5 6-6",
          fill: "none",
          stroke: "#bfced8",
          strokeWidth: "2.5",
          strokeLinecap: "round",
        }),
      ),

      solitaire: element(
        Fragment,
        null,
        element("rect", {
          x: "4",
          y: "5",
          width: "22",
          height: "29",
          rx: "3",
          fill,
          transform: "rotate(-12 15 20)",
        }),
        element("rect", {
          x: "13",
          y: "6",
          width: "22",
          height: "29",
          rx: "3",
          fill: "#f7fbff",
          stroke: "#89a6c9",
        }),
        element("path", { d: "m24 12 6 8q2 6-5 4l2 4h-6l2-4q-7 2-5-4Z", fill: "#2456a6" }),
      ),
    };
    return element(
      "svg",
      { viewBox: "0 0 40 40", "aria-hidden": "true" },
      element(
        "defs",
        null,
        element(
          "linearGradient",
          { id: uid, x2: ".7", y2: "1" },
          element("stop", { stopColor: colors[id][0] }),
          element("stop", { offset: "1", stopColor: colors[id][1] }),
        ),
      ),
      shape[id],
    );
  }

  // ── 창 관리 · 시작 메뉴 · 작업 표시줄 ──

  function StartMark() {
    return element(
      "span",
      { className: "start-mark", "aria-hidden": "true" },
      element("i", null),
      element("i", null),
      element("i", null),
      element("i", null),
    );
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(v, Math.max(a, b)));
  function TaskWindowButton({ item, label, appId, color, active, frames, onActivate, onRestore }) {
    const [show, setShow] = useState(false);
    const host = useRef(null),
      button = useRef(null),
      preview = useRef(null),
      delay = useRef(null);
    function hide() {
      clearTimeout(delay.current);
      setShow(false);
    }
    function scheduleHide() {
      clearTimeout(delay.current);
      delay.current = setTimeout(() => setShow(false), 160);
    }
    function reveal() {
      clearTimeout(delay.current);
      if (item) setShow(true);
    }
    useEffect(() => () => clearTimeout(delay.current), []);
    useLayoutEffect(() => {
      const frame = item && frames.current[item.id],
        target = host.current;
      if (!show || !frame || !target) return;
      function paint() {
        const clone = frame.cloneNode(true);
        const width =
          frame.offsetWidth || (item.max ? frame.parentElement.clientWidth : item.width);
        const height =
          frame.offsetHeight || (item.max ? frame.parentElement.clientHeight : item.height);
        const scale = Math.min(target.clientWidth / width, target.clientHeight / height);
        clone.hidden = false;
        clone.inert = true;
        clone.classList.remove("max");
        clone.style.cssText =
          "position:absolute;left:50%;top:50%;width:" +
          width +
          "px;height:" +
          height +
          "px;transform:translate(-50%,-50%) scale(" +
          scale +
          ");animation:none;pointer-events:none";
        // Scope SVG paint servers to the thumbnail and prevent duplicate document IDs.
        const ids = new Map();
        clone.querySelectorAll("[id]").forEach((el) => {
          const old = el.id;
          el.id = "peek-" + item.id + "-" + old;
          ids.set(old, el.id);
        });
        clone.querySelectorAll("[fill],[stroke],[filter],[href]").forEach((el) => {
          for (const attr of ["fill", "stroke", "filter", "href"]) {
            const value = el.getAttribute(attr);
            if (value?.startsWith("url(#") && ids.has(value.slice(5, -1)))
              el.setAttribute(attr, "url(#" + ids.get(value.slice(5, -1)) + ")");
            else if (value?.startsWith("#") && ids.has(value.slice(1)))
              el.setAttribute(attr, "#" + ids.get(value.slice(1)));
          }
        });
        clone.querySelectorAll("audio,video").forEach((el) => el.remove());
        target.replaceChildren(clone);
        const original = frame.querySelector(".window-body"),
          mirror = clone.querySelector(".window-body");
        if (mirror && original) mirror.scrollTop = original.scrollTop;
      }
      paint();
      const observer = new MutationObserver(paint);
      observer.observe(frame, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      frame.addEventListener("scroll", paint, true);
      return () => {
        observer.disconnect();
        frame.removeEventListener("scroll", paint, true);
        target.replaceChildren();
      };
    }, [show, item, frames]);
    const anchor = button.current?.getBoundingClientRect();
    return element(
      "div",
      {
        className: "task-slot",
        onPointerEnter: reveal,
        onPointerLeave: scheduleHide,
        onFocus: reveal,
        onBlur: (e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) hide();
        },
        onKeyDown: (e) => {
          if (e.key === "Escape" && show) {
            e.stopPropagation();
            button.current?.focus();
            hide();
          }
          if (e.key === "ArrowUp" && item) {
            e.preventDefault();
            reveal();
            if (preview.current) preview.current.focus();
            else requestAnimationFrame(() => preview.current?.focus());
          }
        },
      },
      element(
        "button",
        {
          ref: button,
          title: item ? undefined : label,
          "aria-label": label + " 작업 표시줄",
          "data-running": item ? "true" : undefined,
          "aria-pressed": Boolean(item && active === item.id),
          onClick: () => {
            hide();
            onActivate();
          },
        },
        element("span", { className: "mini-icon " + color }, element(AppGlyph, { id: appId })),
      ),
      show &&
        item &&
        element(
          "div",
          {
            className: "task-peek",
            style: {
              left: anchor
                ? Math.min(
                    Math.max(124 - anchor.left, anchor.width / 2),
                    innerWidth - anchor.left - 124,
                  )
                : "50%",
            },
          },
          element("div", { className: "peek-title" }, element(AppGlyph, { id: appId }), label),
          element("div", { className: "peek-image", ref: host, "aria-hidden": true, inert: true }),
          element("button", {
            className: "peek-open",
            ref: preview,
            "aria-label": label + " 창 보기",
            onClick: () => {
              hide();
              onRestore();
            },
          }),
        ),
    );
  }

  const seatedEarOffsets = Array.from({ length: 48 }, (_, frame) => -frame * 80 + " 0").join(";");
  function SeatedCapybara() {
    const prefix = "capy-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const twitch = useRef(null);
    const ref = (part) => "url(#" + prefix + "-" + part + ")";
    const fur = (props = {}) => element("use", { href: "#" + prefix + "-fur", ...props });
    function twitchEar() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      twitch.current.beginElement();
    }
    return element(
      "button",
      {
        className: "capy-pet",
        type: "button",
        onClick: twitchEar,
        "aria-label": "카피바라 귀 움찔하기",
      },
      element(
        "svg",
        { viewBox: "0 0 256 256", "aria-hidden": true },
        element(
          "defs",
          null,
          element("image", {
            id: prefix + "-fur",
            href: "./assets/capybara.png",
            x: -1792,
            width: 2048,
            height: 256,
          }),
          element(
            "clipPath",
            { id: prefix + "-body" },
            element("path", { d: "M0 0H256V256H0Z M80 54h80v36H80Z", clipRule: "evenodd" }),
          ),
          element(
            "clipPath",
            { id: prefix + "-ears" },
            element("rect", { x: 80, y: 54, width: 80, height: 36 }),
          ),
          element(
            "clipPath",
            { id: prefix + "-lid" },
            element("path", { d: "M84 77H109V97Q98 102 84 97Z" }),
          ),
          element(
            "clipPath",
            { id: prefix + "-eye" },
            element("ellipse", { cx: 97, cy: 94.5, rx: 9.3, ry: 5.8 }),
          ),
        ),
        fur({ clipPath: ref("body") }),
        element(
          "g",
          { clipPath: ref("ears") },
          element(
            "g",
            null,
            element("image", {
              href: "./assets/capybara-seated-ears.png",
              x: 80,
              y: 54,
              width: 3840,
              height: 36,
            }),
            element("animateTransform", {
              ref: twitch,
              attributeName: "transform",
              type: "translate",
              values: seatedEarOffsets,
              calcMode: "discrete",
              dur: ".8s",
              begin: "indefinite",
              restart: "always",
            }),
          ),
        ),
        element(
          "g",
          { clipPath: ref("eye") },
          element(
            "g",
            { className: "capy-lid", clipPath: ref("lid") },
            fur({ transform: "translate(0 -12)" }),
            element("path", {
              d: "M89 95Q96 98 104 94",
              fill: "none",
              stroke: "#644129",
              strokeWidth: 1.5,
              strokeLinecap: "round",
            }),
          ),
        ),
      ),
    );
  }
  function CapybaraGuide({ onClose, launcher, input }) {
    const [phase, setPhase] = useState("enter");
    const [question, setQuestion] = useState("");
    const actor = useRef(null);
    const container = useRef(null);

    useEffect(() => {
      if (phase === "ask") {
        if (
          document.activeElement === launcher.current.guide ||
          document.activeElement === container.current
        )
          input.current?.focus({ preventScroll: true });
        return;
      }
      if (phase === "enter") {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setPhase("ask");
          return;
        }
        const body = actor.current;
        const sprite = body.firstElementChild;
        const travel = body.offsetWidth + 32;
        const start = performance.now();
        let frame;
        function walk(now) {
          const t = Math.min(1, (now - start) / 1850);
          // Keep cadence tied to distance; decelerate through the final quarter.
          const tail = Math.max(0, (t - 0.75) / 0.25);
          const progress = (t - 0.125 * tail * tail) / 0.875;
          const pose = Math.min(11, Math.floor(progress * 12)) % 6;
          body.style.transform = "translateX(" + travel * (1 - progress) + "px)";
          sprite.style.backgroundPositionX = (pose * 100) / 7 + "%";
          if (t < 1) frame = requestAnimationFrame(walk);
          else {
            body.style.removeProperty("transform");
            sprite.style.removeProperty("background-position-x");
            setPhase("settle");
          }
        }
        frame = requestAnimationFrame(walk);
        return () => cancelAnimationFrame(frame);
      }
      const next = phase === "settle" ? "seated" : "ask";
      const delay = phase === "pause" ? 2300 : phase === "settle" ? 160 : 250;
      const timer = setTimeout(() => setPhase(next), delay);
      return () => clearTimeout(timer);
    }, [phase, launcher, input]);
    function submit(event) {
      event.preventDefault();
      if (phase !== "ask" || !question.trim()) return;
      setQuestion("");
      container.current.focus({ preventScroll: true });
      setPhase("pause");
    }
    return element(
      "aside",
      {
        className: "capy-guide",
        ref: container,
        tabIndex: -1,
        "aria-label": "카피바라 길잡이",
        onKeyDown: (e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        },
      },
      (phase === "ask" || phase === "pause") &&
        element(
          "div",
          { className: "capy-bubble" },
          element(
            "strong",
            { role: "status" },
            phase === "ask"
              ? "무엇을 도와드릴까요?"
              : element("span", { className: "capy-dots", "aria-label": "잠시 생각 중" }, "......"),
          ),
          element(
            "button",
            { className: "capy-close", "aria-label": "길잡이 닫기", onClick: onClose },
            "×",
          ),
          element(
            "form",
            { onSubmit: submit },
            element("input", {
              ref: input,
              value: question,
              disabled: phase === "pause",
              placeholder: phase === "pause" ? "" : "질문을 입력하세요",
              "aria-label": "질문",
              autoComplete: "off",
              onChange: (e) => setQuestion(e.target.value),
            }),
            element(
              "button",
              {
                className: "capy-send",
                disabled: phase === "pause",
                type: "submit",
                "aria-label": "질문 보내기",
              },
              element(
                "svg",
                { viewBox: "0 0 20 20", width: 16, height: 16, "aria-hidden": true },
                element("path", { fill: "currentColor", d: "M2 2l17 8-17 8 2-7 8-1-8-1z" }),
              ),
            ),
          ),
        ),
      element(
        "div",
        { ref: actor, className: "capy-actor capy-" + phase },
        phase === "enter" || phase === "settle"
          ? element("div", { className: "capy-sprite", "aria-hidden": true })
          : element(SeatedCapybara),
      ),
    );
  }
  function Desktop({ ready, onRestart }) {
    const [wallpaper, setWallpaper] = useState(readWallpaper);
    const wallpaperDrawing = useRef(null);
    useEffect(() => {
      try {
        wallpaperDrawing.current = JSON.parse(localStorage.getItem(wallpaperStore))?.drawing;
      } catch {}
      function onGalleryChange(event) {
        if (!event.detail?.deleted || event.detail.deleted !== wallpaperDrawing.current) return;
        wallpaperDrawing.current = null;
        setWallpaper("");
        try {
          localStorage.removeItem(wallpaperStore);
        } catch {}
      }
      window.addEventListener(drawingStore, onGalleryChange);
      return () => window.removeEventListener(drawingStore, onGalleryChange);
    }, []);
    function applyWallpaper([source, title], isDrawing) {
      wallpaperDrawing.current = isDrawing ? title : null;
      setWallpaper(galleryImage(source));
      try {
        localStorage.setItem(
          wallpaperStore,
          JSON.stringify(isDrawing ? { drawing: title } : { photo: source }),
        );
        return true;
      } catch {
        return false;
      }
    }
    const [guideOpen, setGuideOpen] = useState(false);
    const guideInput = useRef(null);
    function closeGuide() {
      setGuideOpen(false);
      launchers.current.guide?.focus({ preventScroll: true });
    }
    const space = useRef(null);
    const root = useRef(null);
    const launchers = useRef({});
    const frames = useRef({});
    const [windows, setWindows] = useState([]);
    const [menu, setMenu] = useState(false);
    const [sound, setSound] = useState(false);
    const [volume, setVolume] = useState(() => {
      try {
        const raw = localStorage.getItem("boot-me-volume");
        const n = Number(raw);
        return raw !== null && Number.isFinite(n) ? clamp(n, 0, 100) : 65;
      } catch {
        return 65;
      }
    });
    const previousVolume = useRef(volume || 65);
    const tray = useRef(null);
    const audioContext = useRef(null);
    useEffect(() => {
      try {
        localStorage.setItem("boot-me-volume", String(volume));
      } catch {}
    }, [volume]);
    useEffect(
      () => () => {
        void audioContext.current?.close();
      },
      [],
    );
    useEffect(() => {
      if (!sound) return;
      function outside(e) {
        if (!tray.current?.contains(e.target)) setSound(false);
      }
      document.addEventListener("pointerdown", outside);
      return () => document.removeEventListener("pointerdown", outside);
    }, [sound]);
    async function previewVolume(value) {
      if (!value) return;
      const ctx = audioContext.current ?? (audioContext.current = new AudioContext());
      await ctx.resume();
      const tone = ctx.createOscillator(),
        gain = ctx.createGain(),
        start = ctx.currentTime;
      tone.frequency.value = 660;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime((value / 100) * 0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + 0.19);
      tone.connect(gain);
      gain.connect(ctx.destination);
      tone.start(start);
      tone.stop(start + 0.2);
      tone.onended = () => {
        tone.disconnect();
        gain.disconnect();
      };
    }
    const Speaker = volume === 0 ? VolumeX : volume < 45 ? Volume1 : Volume2;
    const [query, setQuery] = useState("");
    const search = useRef(null);
    const matches = apps.filter((app) =>
      app.name.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const [clock, setClock] = useState(() => new Date());
    const [focusRequest, setFocusRequest] = useState(null);
    const active = windows.findLast((item) => !item.hidden)?.id;
    function patch(id, fields) {
      setWindows((items) => items.map((item) => (item.id === id ? { ...item, ...fields } : item)));
    }
    function raise(id) {
      setWindows((items) => {
        const item = items.find((entry) => entry.id === id);
        return item
          ? [...items.filter((entry) => entry !== item), { ...item, hidden: false }]
          : items;
      });
    }
    const nextWindow = useRef(0);
    function open(appId) {
      const area = space.current;
      if (!area) return;
      const id = ++nextWindow.current;
      const w = area.clientWidth,
        h = area.clientHeight;
      setWindows((items) => {
        const wide = [
          "paint",
          "movies",
          "solitaire",
          "games",
          "playlist",
          "books",
          "photos",
        ].includes(appId);
        const width = Math.min(
          appId === "games"
            ? 1440
            : appId === "books"
              ? 1020
              : wide
                ? 850
                : appId === "mines"
                  ? 520
                  : 690,
          w - 24,
        );
        const height = Math.min(
          appId === "games"
            ? Math.min(675, Math.round((width * 9) / 16))
            : appId === "books"
              ? 792
              : wide
                ? 660
                : 535,
          h - 24,
        );
        const offset = (items.length % 4) * 18;
        return [
          ...items,
          {
            id,
            appId,
            width,
            height,
            x: clamp((w - width) / 2 + offset, 8, w - width - 8),
            y: clamp((h - height) / 2 + offset, 8, h - height - 8),
            hidden: false,
            max: false,
          },
        ];
      });
      setMenu(false);
      setFocusRequest({ id });
    }
    function dismiss(id, minimize = false) {
      if (minimize) patch(id, { hidden: true });
      else setWindows((items) => items.filter((item) => item.id !== id));
      const appId = windows.find((item) => item.id === id)?.appId;
      launchers.current[appId]?.focus({ preventScroll: true });
    }
    function move(e, id, edge = "") {
      if (e.button !== 0 || (!edge && e.target.closest("button"))) return;
      const area = space.current,
        item = windows.find((entry) => entry.id === id);
      if (!area || !item || item.max) return;
      e.preventDefault();
      const handle = area;
      const pointer = e.pointerId,
        startX = e.clientX,
        startY = e.clientY;
      handle.setPointerCapture(pointer);
      function update(event) {
        if (event.pointerId !== pointer || !area || !item) return;
        const dx = event.clientX - startX,
          dy = event.clientY - startY;
        if (!edge) {
          patch(id, {
            x: clamp(item.x + dx, 0, area.clientWidth - item.width),
            y: clamp(item.y + dy, 0, area.clientHeight - item.height),
          });
          return;
        }
        let left = item.x,
          top = item.y;
        let right = left + item.width,
          bottom = top + item.height;
        const minWidth = Math.min(350, item.width),
          minHeight = Math.min(245, item.height);
        if (edge.includes("w")) left = clamp(left + dx, 0, right - minWidth);
        if (edge.includes("e")) right = clamp(right + dx, left + minWidth, area.clientWidth);
        if (edge.includes("n")) top = clamp(top + dy, 0, bottom - minHeight);
        if (edge.includes("s")) bottom = clamp(bottom + dy, top + minHeight, area.clientHeight);
        patch(id, { x: left, y: top, width: right - left, height: bottom - top });
      }
      function end() {
        handle.removeEventListener("pointermove", update);
        handle.removeEventListener("lostpointercapture", end);
      }
      handle.addEventListener("pointermove", update);
      handle.addEventListener("lostpointercapture", end);
    }
    useLayoutEffect(() => {
      if (root.current) root.current.inert = !ready;
      if (ready) root.current?.focus({ preventScroll: true });
    }, [ready]);
    useLayoutEffect(() => {
      if (focusRequest) frames.current[focusRequest.id]?.focus({ preventScroll: true });
    }, [focusRequest]);
    useEffect(() => {
      const ticker = window.setInterval(() => setClock(new Date()), 1e3);
      const area = space.current;
      const observer = new ResizeObserver(() => {
        if (!area) return;
        const w = area.clientWidth,
          h = area.clientHeight;
        if (!w || !h) return;
        setWindows((items) =>
          items.map((item) => {
            const width = Math.min(w, item.width),
              height = Math.min(h, item.height);
            return {
              ...item,
              width,
              height,
              x: clamp(item.x, 0, w - width),
              y: clamp(item.y, 0, h - height),
            };
          }),
        );
      });
      if (area) observer.observe(area);
      const bar = root.current?.querySelector(".taskbar");
      const barObserver = new ResizeObserver(() => {
        if (bar) root.current?.style.setProperty("--taskbar-height", bar.offsetHeight + "px");
      });
      if (bar) barObserver.observe(bar);
      return () => {
        clearInterval(ticker);
        observer.disconnect();
        barObserver.disconnect();
      };
    }, []);
    return element(
      "div",
      {
        ref: root,
        tabIndex: -1,
        className: "desktop",
        "aria-label": "BOOT ME 바탕화면",
        onKeyDown: (e) => {
          if (e.key === "Escape") {
            if (sound) setSound(false);
            else if (menu) setMenu(false);
            else if (active) dismiss(active);
          }
        },
      },
      element(
        "div",
        {
          ref: space,
          className: "workspace",
          onPointerDown: (e) => {
            if (e.target === e.currentTarget) setMenu(false);
          },
        },
        element("div", {
          className: "desktop-wallpaper",
          "aria-hidden": "true",
          style: wallpaper
            ? { backgroundImage: "url(" + JSON.stringify(wallpaper) + ")" }
            : undefined,
        }),
        element(
          "nav",
          { className: "desktop-icons", "aria-label": "바탕화면 앱" },
          desktopColumns.map((column) =>
            element(
              "div",
              {
                key: column.label,
                className: "desktop-icon-column",
                role: "group",
                "aria-label": column.label,
              },
              column.apps.map(({ id, name, color }) =>
                element(
                  "button",
                  {
                    "aria-label": name,
                    key: id,
                    ref: (node) => {
                      launchers.current[id] = node;
                    },
                    onClick: () => {
                      if (id === "guide") {
                        setMenu(false);
                        setSound(false);
                        setGuideOpen(true);
                        guideInput.current?.focus({ preventScroll: true });
                      } else open(id);
                    },
                  },
                  element(
                    "span",
                    { className: "app-icon " + color, "aria-hidden": "true" },
                    id === "guide"
                      ? element("span", { className: "capy-icon capy-sprite" })
                      : element(AppGlyph, { id }),
                  ),
                  element("span", null, name),
                ),
              ),
            ),
          ),
        ),
        guideOpen &&
          ready &&
          element(CapybaraGuide, { onClose: closeGuide, launcher: launchers, input: guideInput }),
        windows.map((item, i) => {
          const { name, color } = apps.find((app) => app.id === item.appId);
          return element(
            "section",
            {
              ref: (node) => {
                frames.current[item.id] = node;
              },
              key: item.id,
              tabIndex: -1,
              hidden: item.hidden,
              "aria-label": name,
              className:
                "window " + (item.max ? "max " : "") + (active === item.id ? "active" : "inactive"),
              style: {
                left: item.x,
                top: item.y,
                width: item.width,
                height: item.height,
                zIndex: i + 3,
              },
              onPointerDown: () => raise(item.id),
              onFocusCapture: () => {
                if (active !== item.id) raise(item.id);
              },
            },
            element(
              "header",
              { className: "titlebar", onPointerDown: (e) => move(e, item.id) },
              element(
                "span",
                null,
                element(
                  "span",
                  { className: "mini-icon " + color },
                  element(AppGlyph, { id: item.appId }),
                ),
                item.appId === "paint" ? "제목 없음 - 그림판" : name,
              ),
              element(
                "div",
                { className: "window-controls" },
                element(
                  "button",
                  {
                    title: "최소화",
                    "aria-label": name + " 최소화",
                    onClick: () => dismiss(item.id, true),
                  },
                  element(
                    "svg",
                    { viewBox: "0 0 16 16", "aria-hidden": "true" },
                    element("path", { d: "M3 8.5h10" }),
                  ),
                ),
                element(
                  "button",
                  {
                    title: item.max ? "크기 복원" : "최대화",
                    className: "maximize",
                    "aria-label": item.max ? name + " 크기 복원" : name + " 최대화",
                    onClick: () => patch(item.id, { max: !item.max }),
                  },
                  element(
                    "svg",
                    { viewBox: "0 0 16 16", "aria-hidden": "true" },
                    item.max
                      ? element(
                          Fragment,
                          null,
                          element("path", { d: "M5.5 4V3q0-.5.5-.5h7q.5 0 .5.5v7q0 .5-.5.5h-1" }),
                          element("rect", { x: "2.5", y: "5.5", width: "8", height: "8", rx: "1" }),
                        )
                      : element("rect", { x: "3.5", y: "3.5", width: "9", height: "9", rx: "1" }),
                  ),
                ),
                element(
                  "button",
                  {
                    title: "닫기",
                    className: "close",
                    "aria-label": name + " 닫기",
                    onClick: () => dismiss(item.id),
                  },
                  element(
                    "svg",
                    { viewBox: "0 0 16 16", "aria-hidden": "true" },
                    element("path", { d: "m3.5 3.5 9 9m0-9-9 9" }),
                  ),
                ),
              ),
            ),
            element(
              "div",
              {
                className:
                  "window-body" +
                  (["paint", "games", "photos", "books", "movies", "playlist"].includes(item.appId)
                    ? " library-body"
                    : ""),
                tabIndex: 0,
                "aria-label": name + " 콘텐츠",
              },
              element(AppContent, {
                id: item.appId,
                volume: volume / 100,
                launch: open,
                applyWallpaper,
              }),
            ),
            ["n", "s", "w", "e", "nw", "ne", "sw", "se"].map((edge) =>
              element("div", {
                key: edge,
                className: "resize resize-" + edge,
                "aria-hidden": true,
                onPointerDown: (e) => move(e, item.id, edge),
              }),
            ),
          );
        }),
      ),
      menu &&
        element(
          "nav",
          { className: "start-menu", "aria-label": "시작 메뉴" },
          element(
            "label",
            { className: "start-search" },
            element(Search, { size: 17 }),
            element("input", {
              ref: search,
              value: query,
              onChange: (e) => setQuery(e.target.value),
              placeholder: "앱 검색",
              "aria-label": "앱 검색",
            }),
          ),
          element("h2", null, query ? "검색 결과" : "고정됨"),
          element(
            "div",
            { className: "pinned-grid" },
            matches.map(({ id, name, color }) =>
              element(
                "button",
                { key: id, onClick: () => open(id) },
                element("span", { className: "mini-icon " + color }, element(AppGlyph, { id })),
                name,
              ),
            ),
          ),
          !matches.length && element("p", null, "검색 결과가 없습니다."),
          !query &&
            element(
              Fragment,
              null,
              element("h2", null, "추천"),
              element(
                "div",
                { className: "suggestions" },
                apps
                  .filter((app) => ["profile", "mines", "solitaire", "playlist"].includes(app.id))
                  .map(({ id, name, color }) =>
                    element(
                      "button",
                      { key: id, onClick: () => open(id) },
                      element(
                        "span",
                        { className: "mini-icon " + color },
                        element(AppGlyph, { id }),
                      ),
                      name,
                    ),
                  ),
              ),
            ),
          element(
            "div",
            { className: "start-footer" },
            element("span", null, element(UserRound, { size: 18 }), " Lee JaeBeom"),
            element(
              "button",
              {
                className: "restart",
                "aria-label": "다시 부팅",
                title: "다시 부팅",
                onClick: onRestart,
              },
              element(Power, { size: 18 }),
            ),
          ),
        ),
      element(
        "footer",
        { className: "taskbar" },
        element(
          "div",
          { className: "task-center" },
          element(
            "button",
            {
              className: "start-button",
              "aria-label": "시작 메뉴",
              "aria-expanded": menu,
              onClick: () => {
                setMenu(!menu);
                setQuery("");
              },
            },
            element(StartMark, null),
          ),
          element(
            "button",
            {
              className: "task-search",
              "aria-label": "앱 검색 열기",
              onClick: () => {
                setMenu(true);
                requestAnimationFrame(() => search.current?.focus());
              },
            },
            element(Search, { size: 17 }),
            "검색",
          ),
          element(
            "div",
            { className: "running" },
            apps.flatMap(({ id, name, color }) => {
              const instances = windows
                .filter((item) => item.appId === id)
                .sort((a, b) => a.id - b.id);
              const pinned = ["profile", "mines", "solitaire"].includes(id);
              return (instances.length ? instances : pinned ? [null] : []).map((item, index) => {
                const label = instances.length > 1 ? name + " (" + (index + 1) + ")" : name;
                function restore() {
                  raise(item.id);
                  setFocusRequest({ id: item.id });
                  setMenu(false);
                }
                return element(TaskWindowButton, {
                  key: item ? item.id : id,
                  item,
                  label,
                  appId: id,
                  color,
                  active,
                  frames,
                  onRestore: restore,
                  onActivate: () => {
                    if (!item) open(id);
                    else if (active === item.id) dismiss(item.id, true);
                    else restore();
                  },
                });
              });
            }),
          ),
        ),
        element(
          "div",
          { className: "tray", ref: tray },
          sound &&
            element(
              "div",
              { className: "volume-panel", role: "group", "aria-label": "사이트 음량" },
              element("label", { htmlFor: "site-volume" }, "사이트 음량"),
              element("output", { htmlFor: "site-volume" }, volume, "%"),
              element(
                "button",
                {
                  "aria-label": volume ? "음소거" : "음소거 해제",
                  onClick: () => {
                    if (volume) {
                      previousVolume.current = volume;
                      setVolume(0);
                    } else {
                      setVolume(previousVolume.current);
                      void previewVolume(previousVolume.current);
                    }
                  },
                },
                element(Speaker, { size: 19 }),
              ),
              element("input", {
                style: { "--level": volume + "%" },
                id: "site-volume",
                type: "range",
                min: "0",
                max: "100",
                value: volume,
                onChange: (e) => setVolume(e.currentTarget.valueAsNumber),
                onPointerUp: (e) => void previewVolume(e.currentTarget.valueAsNumber),
                onKeyUp: (e) => {
                  if (
                    ["ArrowLeft", "ArrowRight", "Home", "End", "ArrowUp", "ArrowDown"].includes(
                      e.key,
                    )
                  )
                    void previewVolume(e.currentTarget.valueAsNumber);
                },
              }),
            ),
          element(Wifi, { size: 16, "aria-hidden": "true" }),
          element(
            "button",
            {
              className: "tray-speaker",
              "aria-label": "사이트 음량 조절",
              "aria-expanded": sound,
              onClick: () => {
                setSound(!sound);
                setMenu(false);
              },
            },
            element(Speaker, { size: 18 }),
          ),
          element(BatteryFull, { size: 18, "aria-hidden": "true" }),
          element(
            "time",
            { dateTime: clock.toISOString() },
            element(
              "strong",
              null,
              clock.toLocaleTimeString("ko-KR", {
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              }),
            ),
            element(
              "small",
              null,
              [
                clock.getFullYear(),
                String(clock.getMonth() + 1).padStart(2, "0"),
                String(clock.getDate()).padStart(2, "0"),
              ].join("-"),
            ),
          ),
        ),
      ),
    );
  }

  // ── 전원 · 부팅 · 스크롤 진입 ──

  function App() {
    const [scene, setScene] = useState("off");
    const [hint, setHint] = useState(false);
    const powerButton = useRef(null);
    useEffect(() => {
      if (scene === "desktop" || scene === "preview") return;
      const timer =
        scene === "boot"
          ? window.setTimeout(() => setScene("preview"), 3e3)
          : window.setTimeout(() => setHint(true), 5e3);
      return () => clearTimeout(timer);
    }, [scene]);
    const camera = useRef(null);
    const screen = useRef(null);
    const section = useRef(null);
    useLayoutEffect(() => {
      if (scene !== "preview" || !screen.current || !section.current || !camera.current) return;
      const monitor = screen.current,
        stage = section.current,
        world = camera.current;
      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      let frame = 0;
      function update() {
        frame = 0;
        const width = world.clientWidth,
          height = world.clientHeight;
        const p = Math.min(
          1,
          Math.max(0, window.scrollY / Math.max(1, stage.clientHeight - height)),
        );
        if (p >= 0.998) {
          setScene("desktop");
          return;
        }
        const travel = motion.matches ? 0 : p * p * (3 - 2 * p);
        const desk = Math.min(width, height * 1.6);
        const originX = width / 2 - desk * 0.07,
          originY = height - desk * 0.325;
        const zoom = Math.pow(Math.max(width / (desk * 0.4), height / (desk * 0.225)), travel);
        world.style.transformOrigin = originX + "px " + originY + "px";
        world.style.transform =
          "translate(" +
          (width / 2 - originX) * travel +
          "px," +
          (height / 2 - originY) * travel +
          "px) scale(" +
          zoom +
          ")";
        const settle = Math.max(0, (travel - 0.72) / 0.28);
        const uiZoom = 0.4 * zoom * (1 - settle) + settle;
        const projectedWidth = desk * uiZoom * (1 - settle) + width * settle;
        const projectedHeight = ((desk * 9) / 16) * uiZoom * (1 - settle) + height * settle;
        const centerX = originX + (width / 2 - originX) * travel;
        const centerY = originY + (height / 2 - originY) * travel;
        const snap = (value) => Math.round(value * devicePixelRatio) / devicePixelRatio;
        const left = snap(centerX - projectedWidth / 2),
          top = snap(centerY - projectedHeight / 2);
        monitor.style.zoom = String(uiZoom);
        monitor.style.transform = "none";
        monitor.style.left = left / uiZoom + "px";
        monitor.style.top = top / uiZoom + "px";
        monitor.style.width = (snap(centerX + projectedWidth / 2) - left) / uiZoom + "px";
        monitor.style.height = (snap(centerY + projectedHeight / 2) - top) / uiZoom + "px";
        stage.style.setProperty("--entry-hint-opacity", String(Math.max(0, 1 - p * 5)));
      }
      function schedule() {
        if (!frame) frame = requestAnimationFrame(update);
      }
      update();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      motion.addEventListener("change", schedule);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("resize", schedule);
        motion.removeEventListener("change", schedule);
        world.removeAttribute("style");
        monitor.removeAttribute("style");
        stage.style.removeProperty("--entry-hint-opacity");
      };
    }, [scene]);
    function restart() {
      setHint(false);
      setScene("off");
      requestAnimationFrame(() => powerButton.current?.focus({ preventScroll: true }));
    }
    return element(
      "main",
      {
        ref: section,
        className: scene === "preview" ? "sequence scroll-sequence" : "sequence",
        "aria-label": "BOOT ME",
      },
      element(
        "div",
        { className: "stage white-stage " + (scene === "off" ? "standby" : "powered") },
        element(
          "div",
          { className: "camera-scene", ref: camera },
          element(
            "div",
            { className: "room white-room", hidden: scene === "desktop" },
            deskArtwork,
            element(
              "div",
              { className: "white-case" },
              caseArtwork,
              scene === "off" &&
                element(
                  Fragment,
                  null,
                  element("button", {
                    ref: powerButton,
                    className: "case-power",
                    "aria-label": "본체 전원 켜기",
                    onClick: () => setScene("boot"),
                  }),
                  hint &&
                    element(
                      "span",
                      { role: "status", className: "power-hint" },
                      "전원 버튼을 클릭하세요",
                    ),
                ),
            ),
          ),
        ),
        element(
          "div",
          { ref: screen, className: "screen" + (scene === "desktop" ? " full" : "") },
          element("div", { className: "screen-frame" }),
          scene === "off" && element("div", { className: "screen-black" }),
          scene === "boot" &&
            element(
              "div",
              { className: "boot-screen", role: "status", "aria-label": "Windows 부팅 중" },
              element(
                "svg",
                { className: "boot-logo", viewBox: "0 0 100 100", "aria-hidden": "true" },
                element("path", {
                  fill: "#00adef",
                  d: "m0 18 42-6v36H0zm46-7 54-8v45H46zM0 52h42v36L0 82zm46 0h54v45l-54-8z",
                }),
              ),
              element(
                "div",
                { className: "boot-dots", "aria-hidden": "true" },
                [0, 1, 2, 3, 4].map((n) =>
                  element("i", { key: n, style: { animationDelay: -n * 0.14 + "s" } }),
                ),
              ),
            ),
          (scene === "preview" || scene === "desktop") &&
            element(Desktop, { ready: scene === "desktop", onRestart: restart }),
        ),
        scene === "preview" &&
          element(
            "div",
            { className: "enter-hint" },
            element(
              "button",
              {
                onClick: () =>
                  window.scrollTo({
                    top: document.documentElement.scrollHeight,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "instant"
                      : "smooth",
                  }),
              },
              "↓ 스크롤하여 바탕화면 진입",
            ),
          ),
      ),
    );
  }
  createRoot(document.getElementById("root")).render(element(App, null));
})();
