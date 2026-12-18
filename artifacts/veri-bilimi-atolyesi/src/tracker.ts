import "./tracker.css";

type BootcampStatus = "Başvuruldu" | "Devam Ediyor" | "Mezun";

type Bootcamp = {
  id: number;
  bootcampName: string;
  company: string;
  status: BootcampStatus;
  createdAt: string;
};

type CurrentSession = {
  user: { id: number; fullName: string } | null;
};

type ApiErrorBody = { error?: string };

const appBase = import.meta.env.BASE_URL;
const appUrl = (path: string) => `${appBase}${path.replace(/^\/+/, "")}`;
const loginLink = document.querySelector<HTMLAnchorElement>("#login-link")!;
const registerLink = document.querySelector<HTMLAnchorElement>("#register-link")!;
const headerLoginLink = document.querySelector<HTMLAnchorElement>("#header-login-link")!;
const authStatus = document.querySelector<HTMLElement>("#auth-status")!;
const authRequired = document.querySelector<HTMLElement>("#auth-required")!;
const trackerContent = document.querySelector<HTMLElement>("#tracker-content")!;
const pageFeedback = document.querySelector<HTMLElement>("#page-feedback")!;
const formFeedback = document.querySelector<HTMLElement>("#form-feedback")!;
const form = document.querySelector<HTMLFormElement>("#bootcamp-form")!;
const submitButton = document.querySelector<HTMLButtonElement>("#submit-bootcamp")!;
const myList = document.querySelector<HTMLElement>("#my-list")!;
const communityList = document.querySelector<HTMLElement>("#discover-list")!;
const myCount = document.querySelector<HTMLElement>("#my-count")!;

loginLink.href = appUrl("login");
registerLink.href = appUrl("register");
headerLoginLink.href = appUrl("login");

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = body as ApiErrorBody | undefined;
    throw new Error(error?.error || "İstek tamamlanamadı. Lütfen yeniden deneyin.");
  }
  return body as T;
}

function setMessage(
  target: HTMLElement,
  message: string,
  tone: "success" | "error" | "info" = "info",
): void {
  target.textContent = message;
  target.dataset.tone = tone;
}

function showPageMessage(message: string, tone: "success" | "error" | "info"): void {
  setMessage(pageFeedback, message, tone);
  pageFeedback.hidden = false;
}

function makeEmptyState(message: string): HTMLParagraphElement {
  const empty = document.createElement("p");
  empty.className = "empty-state";
  empty.textContent = message;
  return empty;
}

function createRecordCard(record: Bootcamp, personal: boolean): HTMLElement {
  const card = document.createElement("article");
  card.className = "record-card";

  const top = document.createElement("div");
  top.className = "record-top";
  const title = document.createElement("h3");
  title.textContent = record.bootcampName;
  const status = document.createElement("span");
  status.className = "status-pill";
  status.dataset.status = record.status;
  status.textContent = record.status;
  top.append(title, status);

  const company = document.createElement("p");
  company.className = "record-company";
  company.textContent = `Kurum: ${record.company}`;

  const date = document.createElement("p");
  date.className = "record-date";
  const createdAt = new Date(record.createdAt);
  date.textContent = Number.isNaN(createdAt.getTime())
    ? ""
    : `Eklendi: ${new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(createdAt)}`;

  card.append(top, company, date);

  if (personal) {
    const actions = document.createElement("div");
    actions.className = "record-actions";
    if (record.status !== "Mezun") {
      const graduate = document.createElement("button");
      graduate.className = "graduate-action";
      graduate.type = "button";
      graduate.textContent = "Mezun olarak işaretle";
      graduate.addEventListener("click", () => updateStatus(record.id, graduate));
      actions.append(graduate);
    }

    const remove = document.createElement("button");
    remove.className = "delete-action";
    remove.type = "button";
    remove.textContent = "Sil";
    remove.addEventListener("click", () => deleteBootcamp(record.id, remove));
    actions.append(remove);
    card.append(actions);
  }

  return card;
}

function renderRecords(target: HTMLElement, records: Bootcamp[], personal: boolean): void {
  target.replaceChildren();
  if (records.length === 0) {
    target.append(
      makeEmptyState(
        personal
          ? "Takip ettiğiniz bootcamp bulunmuyor. İlk kaydınızı yukarıdaki formdan ekleyin."
          : "Henüz topluluk kaydı yok.",
      ),
    );
    return;
  }
  for (const record of records) target.append(createRecordCard(record, personal));
}

async function refreshLists(): Promise<void> {
  const [mine, community] = await Promise.all([
    api<Bootcamp[]>("/bootcamps"),
    api<Bootcamp[]>("/bootcamps/community"),
  ]);
  myCount.textContent = String(mine.length);
  renderRecords(myList, mine, true);
  renderRecords(communityList, community, false);
}

async function updateStatus(id: number, button: HTMLButtonElement): Promise<void> {
  if (!window.confirm("Bu bootcamp kaydını mezun olarak işaretlemek istiyor musunuz?")) return;
  button.disabled = true;
  try {
    await api<Bootcamp>(`/bootcamps/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "Mezun" satisfies BootcampStatus }),
    });
    await refreshLists();
    showPageMessage("Bootcamp durumu güncellendi.", "success");
  } catch (error) {
    showPageMessage(error instanceof Error ? error.message : "Durum güncellenemedi.", "error");
    button.disabled = false;
  }
}

async function deleteBootcamp(id: number, button: HTMLButtonElement): Promise<void> {
  if (!window.confirm("Bu bootcamp kaydını silmek istediğinizden emin misiniz?")) return;
  button.disabled = true;
  try {
    await api<void>(`/bootcamps/${id}`, { method: "DELETE" });
    await refreshLists();
    showPageMessage("Kayıt silindi.", "success");
  } catch (error) {
    showPageMessage(error instanceof Error ? error.message : "Kayıt silinemedi.", "error");
    button.disabled = false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const nameInput = document.querySelector<HTMLInputElement>("#bootcamp-name")!;
  const companyInput = document.querySelector<HTMLInputElement>("#bootcamp-company")!;
  const statusInput = document.querySelector<HTMLSelectElement>("#bootcamp-status")!;
  const bootcampName = nameInput.value.trim();
  const company = companyInput.value.trim();

  if (!bootcampName || !company) {
    setMessage(formFeedback, "Bootcamp adı ve eğitim kurumu zorunludur.", "error");
    return;
  }

  submitButton.disabled = true;
  setMessage(formFeedback, "Kayıt ekleniyor…");
  try {
    await api<Bootcamp>("/bootcamps", {
      method: "POST",
      body: JSON.stringify({
        bootcampName,
        company,
        status: statusInput.value as BootcampStatus,
      }),
    });
    form.reset();
    setMessage(formFeedback, "Bootcamp takip listenize eklendi.", "success");
    await refreshLists();
  } catch (error) {
    setMessage(
      formFeedback,
      error instanceof Error ? error.message : "Kayıt eklenemedi. Lütfen yeniden deneyin.",
      "error",
    );
  } finally {
    submitButton.disabled = false;
  }
});

async function initialize(): Promise<void> {
  let session: CurrentSession;
  try {
    session = await api<CurrentSession>("/auth/me");
  } catch (error) {
    authStatus.textContent = "Hesap bilgileri alınamadı.";
    authRequired.hidden = false;
    showPageMessage(
      error instanceof Error ? error.message : "Sunucuya bağlanılamadı.",
      "error",
    );
    return;
  }

  if (!session.user) {
    authStatus.textContent = "Kişisel takip listeniz için giriş yapın.";
    authRequired.hidden = false;
    return;
  }

  authStatus.textContent = `${session.user.fullName} · kişisel listeniz hazır`;
  trackerContent.hidden = false;
  try {
    await refreshLists();
  } catch (error) {
    showPageMessage(
      error instanceof Error ? error.message : "Takip listesi yüklenemedi.",
      "error",
    );
  }
}

void initialize();
