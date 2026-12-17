import { Dictate, Exports, Language, starters } from "./features";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  HashRouter,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import axios from "axios";
import {
  Layers,
  PenLine,
  History,
  FileText,
  Settings2,
  LogOut,
  Sparkles,
  Lightbulb,
  BriefcaseBusiness,
  Package,
  Mail,
  Copy,
  Menu,
  X,
  ArrowUpRight,
  Upload,
  UserRound,
  Check,
  WandSparkles,
  ChevronRight,
} from "lucide-react";
import "./style.css";

const api = axios.create({ baseURL: "/api" });
const isDemo = import.meta.env.MODE === "demo";
const Router = isDemo ? HashRouter : BrowserRouter;
if (isDemo)
  api.defaults.adapter = async (config) =>
    (await import("./demo")).demo(config);
api.interceptors.request.use((config) => {
  const token = sessionStorage.token;
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
const tools = [
  [
    "Blog ideas",
    "Find fresh angles",
    "e.g. How small businesses can use AI to save time on everyday tasks",
    Lightbulb,
  ],
  [
    "LinkedIn post",
    "Engage your network",
    "Describe a milestone, insight or story to share…",
    BriefcaseBusiness,
  ],
  [
    "Product description",
    "Highlight key features",
    "Describe your product, its audience and benefits…",
    Package,
  ],
  [
    "Email draft",
    "Write clear emails",
    "Who are you writing to and what should they do next?",
    Mail,
  ],
] as const;
const links = [
  ["/", "Create", PenLine],
  ["/documents", "PDF chat", FileText],
  ["/history", "History", History],
  ["/profile", "Profile", UserRound],
] as const;
type Entry = {
  created: string;
  id: number;
  kind: string;
  prompt: string;
  result: string;
  document: string | null;
};
type Doc = { id: string; name: string };
function Waves() {
  return (
    <svg viewBox="0 0 560 180" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="ink">
          <stop stopColor="#ccbaff" stopOpacity="0" />
          <stop offset=".46" stopColor="#ad87ff" />
          <stop offset="1" stopColor="#5931dc" />
        </linearGradient>
      </defs>
      {Array.from({ length: 68 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${125 + i} C155 ${205 - i * 3} 175 ${-80 + i * 3.8} 330 ${79 + i * 1.25} S490 ${185 - i * 3.5} 590 ${-50 + i * 2}`}
          fill="none"
          stroke="url(#ink)"
          strokeWidth="1.1"
        />
      ))}
    </svg>
  );
}
function App() {
  const path = useLocation().pathname,
    go = useNavigate();
  const [user, U] = useState<{
      name: string;
      email: string;
      enabled: boolean;
    }>(),
    [auth, A] = useState(""),
    [menu, M] = useState(false);
  const [tool, T] = useState(0),
    [prompt, P] = useState(""),
    [tone, S] = useState("Professional"),
    [result, R] = useState("");
  const [entries, H] = useState<Entry[]>([]),
    [docs, D] = useState<Doc[]>([]),
    [doc, F] = useState(""),
    [question, Q] = useState("");
  const [error, E] = useState(""),
    [busy, B] = useState(false),
    [copied, C] = useState(false);
  async function run(action: () => Promise<void>) {
    E("");
    B(true);
    try {
      await action();
    } catch (e: any) {
      if (e.response?.status === 401 && sessionStorage.token) {
        logout();
        A("Sign in");
      }
      const info = e.response?.data?.detail;
      E(
        typeof info === "string"
          ? info
          : info?.[0]?.msg || "Request failed. Check the API connection.",
      );
    } finally {
      B(false);
    }
  }
  async function load() {
    U((await api.get("/profile")).data);
    H((await api.get("/history")).data);
    const files = (await api.get("/documents")).data;
    D(files);
    F(files[0]?.id || "");
  }
  useEffect(() => {
    if (isDemo || sessionStorage.token) run(load);
  }, []);
  useEffect(() => {
    M(false);
    E("");
  }, [path]);
  function logout() {
    if (isDemo) {
      location.reload();
      return;
    }
    sessionStorage.removeItem("token");
    selectMore([]);
    search("");
    setSince("");
    setFilter("All");
    setLanguage("English");
    U(undefined);
    D([]);
    H([]);
    F("");
    R("");
    P("");
    Q("");
    go("/");
  }
  function copy(text: string) {
    run(async () => {
      await navigator.clipboard.writeText(text);
      C(true);
      setTimeout(() => C(false), 1600);
    });
  }
  const copyButton = (value: string) => (
    <button onClick={() => copy(value)}>
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
  const [more, selectMore] = useState<string[]>([]);
  const [language, setLanguage] = useState("English");
  const [filter, setFilter] = useState("All"),
    [query, search] = useState(""),
    [since, setSince] = useState("");
  const matches = entries.filter(
    (x) =>
      (filter === "All" ||
        (filter === "PDF chat"
          ? x.document
          : !x.document && filter === x.kind)) &&
      x.created >= since &&
      [x.kind, x.prompt, x.result]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const chat = path === "/documents";
  function submit() {
    if (!user) return A("Sign in");
    run(async () => {
      const response = await api.post(
        chat ? "/documents/" + doc + "/chat" : "/generate",
        chat
          ? { prompt: question, additional: more, language }
          : { language, kind: tools[tool][0], tone, prompt },
      );
      H((prev) => [response.data, ...prev]);
      if (chat) Q("");
      else R(response.data.result);
    });
  }
  const warning = error && <p role="alert">{error}</p>;
  return (
    <>
      {menu && <div className="shade" onClick={() => M(false)} />}
      <aside className={menu ? "show" : ""}>
        <Link to="/" className="brand">
          <i>
            <Layers />
          </i>
          CreatorFlow <em>AI</em>
        </Link>
        <small>Workspace</small>
        {links.map(([url, title, Icon]) => (
          <Link key={url} className={path === url ? "active" : ""} to={url}>
            <Icon />
            {title}
          </Link>
        ))}
        <footer>
          {user ? (
            <>
              <Link to="/profile">
                <i>{user.name[0].toUpperCase()}</i>
                <span className="truncate">{user.name}</span>
              </Link>
              <button disabled={busy} onClick={logout}>
                <LogOut />
                {isDemo ? "Reset demo" : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <strong>Your workspace</strong>
              <p>Sign in to save your creations and chat with PDFs.</p>
              <button onClick={() => A("Sign in")}>
                Sign in <ArrowUpRight />
              </button>
            </>
          )}
        </footer>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => M(true)}>
            <Menu />
          </button>
          Workspace <ChevronRight />{" "}
          <b>{links.find((l) => l[0] === path)?.[1]}</b>
          {user ? (
            <Link className="avatar" to="/profile">
              {user.name[0].toUpperCase()}
            </Link>
          ) : (
            <button
              className="primary ml-auto"
              onClick={() => A("Create account")}
            >
              Create account
            </button>
          )}
        </header>
        <article>
          {!auth && warning}
          {isDemo && (
            <p className="notice">
              Browser demo · Templates and PDF search run in this tab. Refresh
              to erase your session.{" "}
              <a
                style={{ display: "inline", textDecoration: "underline" }}
                href="https://github.com/IzhanRuaif/CreatorFlow-AI"
              >
                Get the full Gemini app
              </a>
            </p>
          )}
          {!isDemo && user && !user.enabled && path === "/" && (
            <p className="notice">
              Local mode · Create a starter template for your topic. Gemini is
              optional for custom writing.
            </p>
          )}
          {path === "/" ? (
            <>
              <section className="hero">
                <Waves />
                <h1>What will you create today?</h1>
                <p>Choose a format and turn your ideas into content.</p>
              </section>
              <h2>Content type</h2>
              <section className="tools">
                {tools.map(([title, caption, , Icon], i) => (
                  <button
                    key={title}
                    aria-pressed={i === tool}
                    disabled={busy}
                    onClick={() => {
                      T(i);
                      R("");
                    }}
                  >
                    <i>
                      <Icon />
                    </i>
                    <strong>{title}</strong>
                    <span>{caption}</span>
                    {tool === i && <Check className="tick" />}
                  </button>
                ))}
              </section>
              <section className="columns">
                <div className="card">
                  <h3>
                    <Settings2 />
                    Prompt details
                  </h3>
                  <label>
                    Prompt templates
                    <select
                      value=""
                      disabled={busy}
                      onChange={(e) => {
                        if (e.target.value) P(e.target.value);
                      }}
                    >
                      <option value="">Choose a starting point…</option>
                      {starters[tool].map((v) => (
                        <option key={v} value={v}>
                          {v.split(".")[0]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Describe your topic
                    <textarea
                      disabled={busy}
                      maxLength={6000}
                      value={prompt}
                      onChange={(e) => P(e.target.value)}
                      placeholder={tools[tool][2]}
                    />
                  </label>
                  <Dictate
                    language={language}
                    append={(s) =>
                      P((v) => (v + " " + s).trim().slice(0, 6000))
                    }
                  />
                  {user?.enabled && (
                    <Language value={language} change={setLanguage} />
                  )}
                  <label>
                    Tone of voice
                    <select
                      disabled={busy}
                      value={tone}
                      onChange={(e) => S(e.target.value)}
                    >
                      {[
                        "Professional",
                        "Friendly",
                        "Casual",
                        "Persuasive",
                        "Playful",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="primary w-full"
                    disabled={busy || !prompt.trim()}
                    onClick={submit}
                  >
                    <Sparkles />
                    {busy ? "Working…" : "Generate content"}
                  </button>
                </div>
                <div className="card output">
                  <h3>
                    <WandSparkles />
                    Generated content {result && copyButton(result)}
                  </h3>
                  {result ? (
                    <>
                      <textarea
                        aria-label="Edit output"
                        dir="auto"
                        className="editor"
                        value={result}
                        onChange={(e) => R(e.target.value)}
                      />
                      <Exports value={result} />
                      <p>
                        Exports include your edits. History keeps the original.
                      </p>
                    </>
                  ) : (
                    <center>
                      <i>
                        <Sparkles />
                      </i>
                      <strong>
                        {busy ? "Working…" : "Your content will appear here"}
                      </strong>
                      <p>Enter a topic and click Generate content.</p>
                    </center>
                  )}
                </div>
              </section>
            </>
          ) : !user ? (
            <div className="card">
              <h1>Sign in to your workspace</h1>
              <button className="primary mt-5" onClick={() => A("Sign in")}>
                Sign in
              </button>
            </div>
          ) : chat ? (
            <>
              <h1>{user.enabled ? "PDF chat" : "Search your PDFs"}</h1>
              <p>
                Upload a text PDF up to 10 MB and 100 pages. Scanned images need
                OCR first.
              </p>
              <p>
                {user.enabled
                  ? "Asking a question sends document text and your question to Gemini."
                  : "Local search finds matching passages and page numbers. Try a keyword or type “overview” for selected passages."}
              </p>
              <div className="card mt-5">
                <label className="upload">
                  <Upload />
                  {busy ? "Working…" : "Upload PDF"}
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file)
                        run(async () => {
                          if (file.size > 10485760) {
                            E("Choose a PDF up to 10 MB.");
                            return;
                          }
                          const data = new FormData();
                          data.append("file", file);
                          const item = (await api.post("/documents", data))
                            .data;
                          D([item, ...docs]);
                          selectMore([]);
                          F(item.id);
                          Q("");
                        });
                    }}
                  />
                </label>
                {doc && (
                  <>
                    <select
                      aria-label="Document"
                      disabled={busy}
                      value={doc}
                      onChange={(e) => {
                        selectMore([]);
                        F(e.target.value);
                        Q("");
                      }}
                    >
                      {docs.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const data = (
                            await api.get("/documents/" + doc + "/download", {
                              responseType: "blob",
                            })
                          ).data;
                          const link = document.createElement("a");
                          link.href = URL.createObjectURL(data);
                          link.download =
                            docs.find((d) => d.id === doc)?.name ||
                            "document.pdf";
                          link.click();
                          setTimeout(
                            () => URL.revokeObjectURL(link.href),
                            30000,
                          );
                        })
                      }
                    >
                      Download original PDF
                    </button>
                    {docs.length > 1 && (
                      <fieldset disabled={busy}>
                        <legend>Include up to three more PDFs</legend>
                        {docs
                          .filter((d) => d.id !== doc)
                          .map((d) => (
                            <label key={d.id}>
                              <input
                                type="checkbox"
                                checked={more.includes(d.id)}
                                disabled={
                                  more.length >= 3 && !more.includes(d.id)
                                }
                                onChange={(e) =>
                                  selectMore(
                                    e.target.checked
                                      ? [...more, d.id]
                                      : more.filter((id) => id !== d.id),
                                  )
                                }
                              />
                              {d.name}
                            </label>
                          ))}
                        <p>Conversations are saved under the primary PDF.</p>
                      </fieldset>
                    )}
                    {user.enabled && (
                      <Language value={language} change={setLanguage} />
                    )}
                    <textarea
                      disabled={busy}
                      placeholder={
                        user.enabled
                          ? "Ask about this PDF…"
                          : "Enter keywords or a question…"
                      }
                      value={question}
                      onChange={(e) => Q(e.target.value)}
                    />
                    <div className="actions">
                      <Dictate
                        language={language}
                        append={(s) =>
                          Q((v) => (v + " " + s).trim().slice(0, 6000))
                        }
                      />
                      <button
                        className="primary"
                        disabled={busy || !question.trim()}
                        onClick={submit}
                      >
                        {user.enabled ? "Ask question" : "Search PDF"}
                      </button>
                    </div>
                    {entries
                      .filter((x) => x.document === doc)
                      .map((x) => (
                        <div
                          className="mt-5 border-t border-gray-200 pt-5"
                          key={x.id}
                        >
                          <p>{x.kind}</p>
                          <strong>{x.prompt}</strong>
                          <pre dir="auto">{x.result}</pre>
                          <div className="actions">
                            {copyButton(x.result)}
                            <Exports value={x.result} />
                          </div>
                        </div>
                      ))}
                  </>
                )}
              </div>
            </>
          ) : path === "/history" ? (
            <>
              <h1>History</h1>
              {!entries.length && (
                <p>
                  Your generated content and PDF conversations will appear here.
                </p>
              )}
              <section className="filters">
                <label>
                  Search history
                  <input
                    type="search"
                    placeholder="Topic, file or answer"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <label>
                  Format
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    {["All", "PDF chat", ...tools.map((t) => t[0])].map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  From date
                  <input
                    type="date"
                    value={since}
                    onChange={(e) => setSince(e.target.value)}
                  />
                </label>
              </section>
              <p>
                {matches.length} of {entries.length} entries
              </p>
              {matches.map((x) => (
                <details className="card mt-4" key={x.id}>
                  <summary>
                    {x.kind} · {x.prompt}
                  </summary>
                  <p>{x.created.slice(0, 16).replace("T", " ")} UTC</p>
                  <pre dir="auto">{x.result}</pre>
                  <div className="actions">
                    {copyButton(x.result)}
                    <Exports value={x.result} />
                    <button
                      className="danger"
                      disabled={busy}
                      onClick={() => {
                        if (confirm("Permanently delete this entry?"))
                          run(async () => {
                            await api.delete("/history/" + x.id);
                            H(entries.filter((row) => row.id !== x.id));
                          });
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </details>
              ))}
            </>
          ) : (
            <form
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                const name = new FormData(e.currentTarget).get("name");
                run(async () => {
                  U((await api.patch("/profile", { name })).data);
                  go("/");
                });
              }}
            >
              <h1>Profile</h1>
              <p>{user.email}</p>
              <label>
                Display name
                <input
                  required
                  maxLength={80}
                  name="name"
                  defaultValue={user.name}
                />
              </label>
              <button className="primary" disabled={busy}>
                Save changes
              </button>
            </form>
          )}
        </article>
      </main>
      {auth && (
        <div className="shade grid place-items-center">
          <form
            className="card"
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              run(async () => {
                sessionStorage.token = (
                  await api.post(
                    auth === "Sign in" ? "/login" : "/register",
                    data,
                  )
                ).data.token;
                await load();
                A("");
                M(false);
              });
            }}
          >
            <button
              type="button"
              className="float-right"
              aria-label="Close"
              onClick={() => {
                A("");
                E("");
              }}
            >
              <X />
            </button>
            <h1>{auth}</h1>
            {warning}
            {auth !== "Sign in" && (
              <label>
                Name
                <input name="name" required maxLength={80} />
              </label>
            )}
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                placeholder="At least 8 characters"
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <button className="primary w-full" disabled={busy}>
              {auth}
            </button>
            <button
              type="button"
              className="mt-4 w-full"
              onClick={() => {
                A(auth === "Sign in" ? "Create account" : "Sign in");
                E("");
              }}
            >
              {auth === "Sign in" ? "Create account" : "Sign in"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Router>
    <App />
  </Router>,
);
