import { useEffect, useMemo, useState } from "react";

const WORD_SETS = [
  { file: "default.txt", name: "500 слів" },
  { file: "hawaii.txt", name: "Гавайська вечірка" },
  { file: "dishes.txt", name: "Страви" },
];
const UA_LETTERS = "АБВГҐДЕЄЖЗІЇКЛМНОПРСТУФХЦЧШЩЮЯ".split("");

function shuffle(words) {
  const nextWords = words.slice();

  for (let i = nextWords.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [nextWords[i], nextWords[j]] = [nextWords[j], nextWords[i]];
  }

  return nextWords;
}

function randomLetter() {
  return UA_LETTERS[Math.floor(Math.random() * UA_LETTERS.length)];
}

function parseWords(text) {
  return text
    .split(/\r?\n/)
    .map((word) => word.trim())
    .filter(Boolean);
}

export default function App() {
  const [selectedSet, setSelectedSet] = useState(WORD_SETS[0].file);
  const [words, setWords] = useState([]);
  const [queue, setQueue] = useState([]);
  const [usedCount, setUsedCount] = useState(0);
  const [currentWord, setCurrentWord] = useState("Завантаження...");
  const [letterModeOn, setLetterModeOn] = useState(false);
  const [currentLetter, setCurrentLetter] = useState("");
  const [error, setError] = useState("");

  const selectedSetName = useMemo(
    () => WORD_SETS.find((set) => set.file === selectedSet)?.name ?? "Набір",
    [selectedSet],
  );

  function resetWords(nextWords = words) {
    setQueue(shuffle(nextWords));
    setUsedCount(0);
    setCurrentWord(nextWords.length ? "Готово" : "Немає слів");
    setCurrentLetter(letterModeOn && nextWords.length ? randomLetter() : "");
  }

  useEffect(() => {
    let isActive = true;

    fetch(`/words/${selectedSet}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Не вдалося завантажити набір ${selectedSet}`);
        }

        return response.text();
      })
      .then((text) => {
        if (!isActive) return;

        const nextWords = parseWords(text);
        setWords(nextWords);
        setError("");
        setQueue(shuffle(nextWords));
        setUsedCount(0);
        setCurrentWord(nextWords.length ? "Готово" : "Немає слів");
        setCurrentLetter(letterModeOn && nextWords.length ? randomLetter() : "");
      })
      .catch((loadError) => {
        if (!isActive) return;

        console.error(loadError);
        setWords([]);
        setQueue([]);
        setUsedCount(0);
        setCurrentWord("Помилка");
        setCurrentLetter("");
        setError("Не вдалося завантажити набір слів");
      });

    return () => {
      isActive = false;
    };
  }, [selectedSet]);

  function handleNextWord() {
    if (queue.length === 0) {
      setCurrentWord("Слова закінчилися");
      setCurrentLetter("");
      return;
    }

    const [word, ...rest] = queue;
    setQueue(rest);
    setUsedCount((count) => count + 1);
    setCurrentWord(word);
    setCurrentLetter(letterModeOn ? randomLetter() : "");
  }

  function handleSkipWord() {
    if (queue.length === 0) {
      setCurrentWord("Немає слів");
      setCurrentLetter("");
      return;
    }

    const [word, ...rest] = queue;
    const nextQueue = [...rest, word];

    setQueue(nextQueue);
    setCurrentWord(nextQueue[0] ?? "Немає слів");
    setCurrentLetter(letterModeOn ? randomLetter() : "");
  }

  function handleLetterToggle() {
    setLetterModeOn((isOn) => {
      const nextValue = !isOn;
      setCurrentLetter(nextValue && words.length ? randomLetter() : "");
      return nextValue;
    });
  }

  return (
    <main className="wrap">
      <section className="card" aria-label="Гра Аліас">
        <div className="top-row">
          <h1 className="title">Аліас</h1>

          <label className="sr-only" htmlFor="wordSetSelect">
            Набір слів
          </label>
          <select
            id="wordSetSelect"
            value={selectedSet}
            onChange={(event) => setSelectedSet(event.target.value)}
            aria-label="Набір слів"
          >
            {WORD_SETS.map((set) => (
              <option key={set.file} value={set.file}>
                {set.name}
              </option>
            ))}
          </select>

          <div className="counter">
            {usedCount} / {words.length}
          </div>
        </div>

        <div className="word-area">
          <div className="word-label">{selectedSetName}</div>
          <div className="word">{currentWord}</div>

          {currentLetter ? (
            <div className="letter-pill">
              <div className="letter-label">Поясни словами на літеру:</div>
              <div className="letter-char">{currentLetter}</div>
            </div>
          ) : null}
        </div>

        <div className="controls">
          <div className="buttons-row">
            <button className="secondary" type="button" onClick={handleSkipWord}>
              Пропустити
            </button>
            <button className="primary" type="button" onClick={handleNextWord}>
              Далі
              <span className="button-icon" aria-hidden="true">
                ▶
              </span>
            </button>
          </div>

          <div className="footer-row">
            <button
              className={`pill-toggle ${letterModeOn ? "toggle-active" : ""}`}
              type="button"
              onClick={handleLetterToggle}
              aria-pressed={letterModeOn}
            >
              <span>Режим літери</span>
              <span className="toggle-switch" aria-hidden="true">
                <span className="toggle-thumb" />
              </span>
            </button>

            <button className="reset-link" type="button" onClick={() => resetWords()}>
              Скинути слова
            </button>
          </div>

          <div className={error ? "tiny-label error" : "tiny-label"}>
            {error || "Увімкни режим літери, щоб побачити на яку літеру пояснювати."}
          </div>
        </div>
      </section>
    </main>
  );
}
