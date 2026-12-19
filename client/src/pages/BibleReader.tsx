import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Minus, Plus, Search } from "lucide-react";

type ApiBook = { id: string; name: string; url: string };
type ApiVerse = { book_id: string; book: string; book_name?: string; chapter: number; verse: number; text: string };
type BookCatalog = { translation: { identifier: string; name: string; license: string }; books: ApiBook[] };
type BookMetadata = { chapters: { chapter: number }[] };
type ChapterData = { translation: { name: string }; verses: ApiVerse[] };
type SearchData = { reference: string; translation_name: string; verses: ApiVerse[] };

const API_ROOT = "https://bible-api.com";
const TRANSLATION = "arc1911";

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  const data = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) {
    if (response.status === 429) throw new Error("A Bíblia está a receber muitas consultas. Aguarda um pouco e tenta novamente.");
    throw new Error(data.error || "A fonte bíblica está temporariamente indisponível.");
  }
  return data as T;
}

function ScriptureVerses({ verses, fontSize, selectedVerse }: { verses: ApiVerse[]; fontSize: number; selectedVerse?: string }) {
  const visibleVerses = selectedVerse && selectedVerse !== "all"
    ? verses.filter((verse) => verse.verse === Number(selectedVerse))
    : verses;
  if (!visibleVerses.length) return <p className="bible-status">Não há versículos para apresentar.</p>;
  return <div className="bible-verses" style={{ fontSize: `${fontSize}px` }} aria-live="polite">
    {visibleVerses.map((verse) => <p className="bible-verse" key={`${verse.book_id}-${verse.chapter}-${verse.verse}`}><strong>{verse.verse}</strong><span>{verse.text}</span></p>)}
  </div>;
}

export default function BibleReader() {
  const [books, setBooks] = useState<ApiBook[]>([]);
  const [bookId, setBookId] = useState("");
  const [chapters, setChapters] = useState<number[]>([]);
  const [chapter, setChapter] = useState("");
  const [verses, setVerses] = useState<ApiVerse[]>([]);
  const [selectedVerse, setSelectedVerse] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<SearchData | null>(null);
  const [searchReference, setSearchReference] = useState("");
  const [fontSize, setFontSize] = useState(20);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const chapterCache = useRef(new Map<string, ApiVerse[]>());
  const bookCache = useRef(new Map<string, number[]>());

  useEffect(() => {
    document.title = "Abrir Bíblia | Alto Refúgio";
    const controller = new AbortController();
    void getJson<BookCatalog>(`${API_ROOT}/data/${TRANSLATION}`, controller.signal)
      .then((data) => {
        setBooks(data.books);
        setBookId(data.books[0]?.id || "");
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setCatalogError(reason instanceof Error ? reason.message : "Não foi possível carregar a Bíblia.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingBooks(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!bookId) return;
    const cached = bookCache.current.get(bookId);
    if (cached) {
      setChapters(cached);
      setChapter((current) => cached.includes(Number(current)) ? current : String(cached[0] || ""));
      return;
    }
    const controller = new AbortController();
    setChapters([]);
    setChapter("");
    setError("");
    void getJson<BookMetadata>(`${API_ROOT}/data/${TRANSLATION}/${encodeURIComponent(bookId)}`, controller.signal)
      .then((data) => {
        const chapterNumbers = data.chapters.map((item) => item.chapter);
        bookCache.current.set(bookId, chapterNumbers);
        setChapters(chapterNumbers);
        setChapter(String(chapterNumbers[0] || ""));
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Não foi possível carregar os capítulos.");
      });
    return () => controller.abort();
  }, [bookId]);

  useEffect(() => {
    if (!bookId || !chapter) return;
    const key = `${bookId}/${chapter}`;
    const cached = chapterCache.current.get(key);
    if (cached) {
      setVerses(cached);
      setSelectedVerse("all");
      setSearchResults(null);
      return;
    }
    const controller = new AbortController();
    setLoadingChapter(true);
    setError("");
    setSearchResults(null);
    void getJson<ChapterData>(`${API_ROOT}/data/${TRANSLATION}/${encodeURIComponent(bookId)}/${chapter}`, controller.signal)
      .then((data) => {
        chapterCache.current.set(key, data.verses);
        setVerses(data.verses);
        setSelectedVerse("all");
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Não foi possível carregar este capítulo.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingChapter(false); });
    return () => controller.abort();
  }, [bookId, chapter]);

  const submitSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchText.trim();
    if (!query) return;
    setLoadingSearch(true);
    setError("");
    setSearchResults(null);
    try {
      const result = await getJson<SearchData>(`${API_ROOT}/${encodeURIComponent(query)}?translation=${TRANSLATION}`);
      if (!result.verses?.length) throw new Error("Não foi encontrado esse trecho. Confirma o nome do livro, capítulo e versículo.");
      setSearchReference(result.reference || query);
      setSearchResults(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível pesquisar este trecho.");
    } finally {
      setLoadingSearch(false);
    }
  };

  const changeBook = (value: string) => {
    setBookId(value);
    setChapter("");
    setVerses([]);
    setSearchResults(null);
    setError("");
  };

  const changeChapter = (value: string) => {
    setChapter(value);
    setSearchResults(null);
    setError("");
  };

  const chapterIndex = chapters.indexOf(Number(chapter));
  const currentBook = books.find((book) => book.id === bookId);
  const moveChapter = (offset: number) => {
    const nextChapter = chapters[chapterIndex + offset];
    if (nextChapter) changeChapter(String(nextChapter));
  };

  return <main className="bible-page">
    <header className="bible-header">
      <a className="bible-logo" href="/" aria-label="Voltar ao Alto Refúgio"><img src="/alto-refugio-logo.png" alt="Alto Refúgio" /></a>
      <a className="bible-home-link" href="/"><ArrowLeft size={15} /> Alto Refúgio</a>
    </header>
    <div className="bible-main">
      <section className="bible-intro">
        <p className="eyebrow"><span className="eyebrow-mark" /> LEITURA DIRECTA DA BÍBLIA</p>
        <h1><BookOpen size={31} strokeWidth={1.5} /> Abrir Bíblia</h1>
        <p>Escolhe um livro, capítulo e versículo ou pesquisa uma referência. O texto é carregado da API, sem geração por IA.</p>
      </section>

      <section className="bible-search-panel" aria-label="Pesquisar passagem bíblica">
        <form className="bible-search-form" onSubmit={(event) => void submitSearch(event)}>
          <label htmlFor="bible-reference-search">Pesquisar passagem</label>
          <div className="bible-search-row"><input id="bible-reference-search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Ex.: João 3:16" maxLength={100} /><button className="bible-search-button" type="submit" disabled={loadingSearch || !searchText.trim()}><Search size={16} /> {loadingSearch ? "A pesquisar…" : "Pesquisar"}</button></div>
        </form>
        <div className="bible-select-grid">
          <label htmlFor="bible-book">Livro<select id="bible-book" value={bookId} onChange={(event) => changeBook(event.target.value)} disabled={loadingBooks || books.length === 0}><option value="">{loadingBooks ? "A carregar livros…" : "Escolhe um livro"}</option>{books.map((book) => <option key={book.id} value={book.id}>{book.name}</option>)}</select></label>
          <label htmlFor="bible-chapter">Capítulo<select id="bible-chapter" value={chapter} onChange={(event) => changeChapter(event.target.value)} disabled={!chapters.length}><option value="">Escolhe</option>{chapters.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label htmlFor="bible-verse">Versículo<select id="bible-verse" value={selectedVerse} onChange={(event) => { setSelectedVerse(event.target.value); setSearchResults(null); }} disabled={!verses.length}><option value="all">Todo o capítulo</option>{verses.map((verse) => <option key={verse.verse} value={verse.verse}>{verse.verse}</option>)}</select></label>
        </div>
      </section>

      <div className="bible-reading-toolbar">
        <div className="bible-chapter-navigation"><button type="button" onClick={() => moveChapter(-1)} disabled={chapterIndex <= 0 || loadingChapter}><ChevronLeft size={17} /> Capítulo anterior</button><button type="button" onClick={() => moveChapter(1)} disabled={chapterIndex < 0 || chapterIndex >= chapters.length - 1 || loadingChapter}>Próximo capítulo <ChevronRight size={17} /></button></div>
        <div className="bible-font-controls" aria-label="Tamanho da letra"><span>Letra</span><button type="button" aria-label="Diminuir letra" onClick={() => setFontSize((size) => Math.max(16, size - 2))} disabled={fontSize <= 16}><Minus size={15} /></button><button type="button" aria-label="Aumentar letra" onClick={() => setFontSize((size) => Math.min(32, size + 2))} disabled={fontSize >= 32}><Plus size={15} /></button></div>
      </div>

      <section className="bible-reading" aria-label="Texto bíblico" aria-busy={loadingBooks || loadingChapter || loadingSearch}>
        {catalogError ? <p className="bible-error" role="alert">{catalogError}</p> : null}
        {error ? <p className="bible-error" role="alert">{error}</p> : null}
        {loadingBooks || loadingChapter || loadingSearch ? <p className="bible-status" role="status">A consultar a Bíblia…</p> : null}
        {!loadingBooks && !loadingChapter && !loadingSearch && !error && searchResults ? <><div className="bible-reading-heading"><p className="eyebrow">RESULTADO DA PESQUISA</p><h2>{searchReference}</h2></div><ScriptureVerses verses={searchResults.verses} fontSize={fontSize} /></> : null}
        {!loadingBooks && !loadingChapter && !loadingSearch && !error && !searchResults && verses.length > 0 ? <><div className="bible-reading-heading"><p className="eyebrow">{currentBook?.name || verses[0].book}</p><h2>{currentBook?.name || verses[0].book} {chapter}</h2></div><ScriptureVerses verses={verses} fontSize={fontSize} selectedVerse={selectedVerse} /></> : null}
        {!loadingBooks && !loadingChapter && !catalogError && !error && !searchResults && !verses.length ? <p className="bible-status">Escolhe um livro e capítulo para começar a leitura.</p> : null}
      </section>

      <footer className="bible-source">Tradução: <strong>Almeida Revista e Corrigida (1911)</strong> · Fonte: <a href="https://bible-api.com/" target="_blank" rel="noreferrer">bible-api.com</a> · Texto de domínio público.</footer>
    </div>
  </main>;
}
