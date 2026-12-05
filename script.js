/* BookSwap Club — interações, navegação, XP e coleção de cards */
"use strict";

const starterBooks = [
  { id: 1, title: "A Biblioteca da Meia-Noite", author: "Matt Haig", genre: "Fantasia", emoji: "🌙", color: "#4b478e", owner: "Luna" },
  { id: 2, title: "O Guia do Mochileiro", author: "Douglas Adams", genre: "Sci-Fi", emoji: "🚀", color: "#d9a441", owner: "Caio" },
  { id: 3, title: "Demon Slayer", author: "Koyoharu Gotouge", genre: "Mangá", emoji: "⚔️", color: "#d66a5e", owner: "Mika" },
  { id: 4, title: "O Homem de Giz", author: "C. J. Tudor", genre: "Suspense", emoji: "🕵️", color: "#648c83", owner: "Theo" },
  { id: 5, title: "O Castelo Animado", author: "Diana Wynne Jones", genre: "Fantasia", emoji: "🏰", color: "#b879ad", owner: "Bia" },
  { id: 6, title: "Neuromancer", author: "William Gibson", genre: "Sci-Fi", emoji: "🤖", color: "#3c8b9d", owner: "Ravi" }
];

const literaryCards = [
  { name: "Guardião Lunar", emoji: "🌙", rarity: "Rara" },
  { name: "Dragão das Páginas", emoji: "🐉", rarity: "Épica" },
  { name: "Navegante Cósmico", emoji: "🛸", rarity: "Rara" },
  { name: "Gato Bibliotecário", emoji: "🐈", rarity: "Comum" },
  { name: "Fênix Literária", emoji: "🔥", rarity: "Lendária" },
  { name: "Cavaleira dos Mangás", emoji: "🗡️", rarity: "Épica" }
];

const $ = (id) => document.getElementById(id);
const readStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
};

let books = readStorage("bookSwapBooks", starterBooks);
let loans = readStorage("bookSwapLoans", []);
let discoveredCards = readStorage("bookSwapCards", [0]);
let totalXP = Number(localStorage.getItem("bookSwapTotalXP") || 35);
let nickname = localStorage.getItem("bookSwapNickname") || "Leitor(a) iniciante";
let selectedGenre = "Todos";
let toastTimer;

/* Salva o estado do protótipo neste navegador. */
function saveData() {
  localStorage.setItem("bookSwapBooks", JSON.stringify(books));
  localStorage.setItem("bookSwapLoans", JSON.stringify(loans));
  localStorage.setItem("bookSwapCards", JSON.stringify(discoveredCards));
  localStorage.setItem("bookSwapTotalXP", String(totalXP));
  localStorage.setItem("bookSwapNickname", nickname);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

/* XP acumula; a cada 100 pontos o leitor sobe de nível. */
function earnXP(points, message) {
  const oldLevel = Math.floor(totalXP / 100) + 1;
  totalXP += points;
  const newLevel = Math.floor(totalXP / 100) + 1;
  saveData();
  renderStats();
  if (newLevel > oldLevel) {
    showToast(`🎉 SUBIU DE NÍVEL! Agora você é nível ${newLevel}!`);
  } else if (message) {
    showToast(`${message} +${points} XP`);
  }
}

function renderStats() {
  const level = Math.floor(totalXP / 100) + 1;
  const currentXP = totalXP % 100;
  $("level").textContent = level;
  $("xp").textContent = currentXP;
  $("xpFill").style.width = `${currentXP}%`;
  $("statLoans").textContent = loans.length;
  $("statCards").textContent = discoveredCards.length;
  $("statTotalXp").textContent = totalXP;
  $("cardProgress").textContent = `${discoveredCards.length} / ${literaryCards.length} cartas`;
  $("profileName").textContent = nickname;
  $("headerAvatar").textContent = nickname.charAt(0).toUpperCase();
}

/* Busca textual e filtro de gênero atualizam os cards sem recarregar a página. */
function renderBooks() {
  const query = $("searchInput").value.trim().toLocaleLowerCase("pt-BR");
  const filtered = books.filter((book) => {
    const matchesGenre = selectedGenre === "Todos" || book.genre === selectedGenre;
    const searchable = `${book.title} ${book.author} ${book.genre} ${book.owner}`.toLocaleLowerCase("pt-BR");
    return matchesGenre && searchable.includes(query);
  });

  $("bookCount").textContent = `${filtered.length} livros`;
  $("bookList").innerHTML = filtered.map((book) => `
    <article class="book-card">
      <div class="book-cover" style="background:${book.color}">${book.emoji}</div>
      <h3>${escapeHTML(book.title)}</h3>
      <div class="book-author">${escapeHTML(book.author)} · ${escapeHTML(book.genre)}</div>
      <span class="book-tag">${book.owner === "Você" ? "Seu livro" : `Disponível · ${escapeHTML(book.owner)}`}</span>
      <button class="primary request-button" data-book-id="${book.id}">${book.owner === "Você" ? "Livro cadastrado ✓" : "Quero trocar ↗"}</button>
    </article>
  `).join("") || `<div class="empty-state"><span>📚</span>Nenhum livro encontrado.<br>Tente outro título ou gênero.</div>`;

  document.querySelectorAll(".request-button").forEach((button) => {
    button.addEventListener("click", () => requestBook(Number(button.dataset.bookId)));
  });
}

/* Evita inserir texto digitado pelo usuário como HTML. */
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

/* Solicitação demonstrativa: registra no perfil e concede XP. */
function requestBook(bookId) {
  const book = books.find((item) => item.id === bookId);
  if (!book) return;
  if (book.owner === "Você") {
    showToast("Esse livro já está cadastrado por você.");
    return;
  }
  if (loans.some((loan) => loan.id === bookId)) {
    showToast("Você já solicitou esse livro!");
    return;
  }
  loans.push({ ...book, status: "Solicitação enviada" });
  saveData();
  renderLoans();
  renderStats();
  earnXP(15, "Solicitação enviada!");
}

function renderLoans() {
  $("loanList").innerHTML = loans.map((loan) => `
    <article class="panel loan-row">
      <div class="loan-cover" style="background:${loan.color}">${loan.emoji}</div>
      <div class="loan-info"><b>${escapeHTML(loan.title)}</b><small>Com ${escapeHTML(loan.owner)} · ${escapeHTML(loan.genre)}</small></div>
      <span class="loan-status">${escapeHTML(loan.status)}</span>
    </article>
  `).join("") || `<div class="empty-state"><span>🤝</span>Você ainda não tem solicitações.<br>Explore os livros e peça sua primeira troca!</div>`;
}

/* Monta o álbum e diferencia cartas descobertas das cartas bloqueadas. */
function renderCards() {
  $("cardGrid").innerHTML = literaryCards.map((card, index) => {
    const unlocked = discoveredCards.includes(index);
    return `
      <article class="collect-card ${unlocked ? "" : "locked"}">
        <div class="card-emoji">${unlocked ? card.emoji : "🔒"}</div>
        <b>${unlocked ? card.name : "Carta misteriosa"}</b>
        <small>${unlocked ? card.rarity : "Ainda não descoberta"}</small>
      </article>
    `;
  }).join("");
  $("cardProgress").textContent = `${discoveredCards.length} / ${literaryCards.length} cartas`;
}

/* Abre um pacote e entrega uma carta ainda não coletada. */
function openLiteraryPack() {
  const missing = literaryCards.map((card, index) => index).filter((index) => !discoveredCards.includes(index));
  if (missing.length === 0) {
    showToast("🏆 Álbum completo! Você é uma Lenda Literária!");
    return;
  }
  const randomIndex = missing[Math.floor(Math.random() * missing.length)];
  const card = literaryCards[randomIndex];
  discoveredCards.push(randomIndex);
  saveData();
  renderCards();
  earnXP(20, "Pacote aberto!");
  $("rewardEmoji").textContent = card.emoji;
  $("rewardTitle").textContent = `Nova carta: ${card.name}`;
  $("rewardText").textContent = `Você encontrou uma carta ${card.rarity}! Ela já está no seu álbum.`;
  $("rewardModal").classList.add("show");
}

function addBook(event) {
  event.preventDefault();
  const title = $("newTitle").value.trim();
  const author = $("newAuthor").value.trim();
  if (!title || !author) {
    showToast("Preencha o título e o autor do livro.");
    return;
  }
  books.unshift({
    id: Date.now(), title, author, genre: $("newGenre").value,
    emoji: "📘", color: "#10B981", owner: "Você"
  });
  $("addBookForm").reset();
  saveData();
  renderBooks();
  earnXP(10, "Livro cadastrado!");
}

/* Troca de telas pela barra inferior. */
function navigateTo(pageId) {
  document.querySelectorAll(".page").forEach((page) => page.classList.toggle("active", page.id === pageId));
  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function editNickname() {
  const answer = prompt("Como quer ser chamado(a)?", nickname);
  if (answer && answer.trim()) {
    nickname = answer.trim().slice(0, 24);
    saveData();
    renderStats();
    $("profileAvatar").textContent = "😎";
    showToast(`Bem-vindo(a), ${nickname}!`);
  }
}

/* Eventos principais */
$("enterApp").addEventListener("click", () => $("splash").classList.add("hidden"));
$("searchInput").addEventListener("input", renderBooks);
$("addBookForm").addEventListener("submit", addBook);
$("openPack").addEventListener("click", openLiteraryPack);
$("closeReward").addEventListener("click", () => $("rewardModal").classList.remove("show"));
$("editName").addEventListener("click", editNickname);
$("headerAvatar").addEventListener("click", () => navigateTo("profile"));

document.querySelectorAll(".nav-button").forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.page));
});
document.querySelectorAll(".chip").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((chip) => chip.classList.remove("active"));
    button.classList.add("active");
    selectedGenre = button.dataset.filter;
    renderBooks();
  });
});

/* Inicialização: restaura os dados salvos e desenha as telas. */
function init() {
  $("profileAvatar").textContent = "🧑‍🚀";
  renderBooks();
  renderLoans();
  renderCards();
  renderStats();
}
init();
