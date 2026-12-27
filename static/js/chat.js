/*
 * 규칙 기반 퇴원교육 챗봇 (서버 없이 브라우저에서 동작 → GitHub Pages 호환)
 * 내용은 content/content.json 에서 수정합니다.
 */
(function () {
  "use strict";

  const DATA = JSON.parse(document.getElementById("content-data").textContent);
  const META = DATA.meta;
  const STORAGE_VIEWED = "heart-chatbot:viewed";
  const STORAGE_FONT = "heart-chatbot:font-large";
  const TYPING_DELAY = 350;

  const chatEl = document.getElementById("chat");
  const formEl = document.getElementById("chat-form");
  const inputEl = document.getElementById("chat-input");
  const progressEl = document.querySelector(".progress");
  const progressText = document.getElementById("progress-text");
  const progressFill = document.getElementById("progress-fill");

  // ---------- 데이터 인덱스 ----------
  const topicMap = new Map();
  DATA.categories.forEach((cat) =>
    cat.topics.forEach((topic) => topicMap.set(topic.id, { cat, topic }))
  );
  const requiredCats = DATA.categories.filter((c) => c.required !== false);

  // ---------- 저장소 (사생활 보호 모드 등에서 실패해도 동작하도록) ----------
  const storage = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* 무시 */
      }
    },
  };

  const viewed = new Set(storage.get(STORAGE_VIEWED, []));
  const isCatDone = (cat) => cat.topics.every((t) => viewed.has(t.id));
  const isAllDone = () => requiredCats.every(isCatDone);
  let completionShown = isAllDone();

  function markViewed(topicId) {
    viewed.add(topicId);
    storage.set(STORAGE_VIEWED, [...viewed]);
    updateProgress();
  }

  function updateProgress() {
    const done = requiredCats.filter(isCatDone).length;
    const total = requiredCats.length;
    progressText.textContent = `${done} / ${total}`;
    progressFill.style.width = total ? `${(done / total) * 100}%` : "0";
    progressEl.classList.toggle("complete", done === total);
  }

  // ---------- DOM 헬퍼 ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function scrollToBottom() {
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function addRow(role, bubble) {
    const row = el("div", `msg ${role}`);
    row.appendChild(bubble);
    chatEl.appendChild(row);
    scrollToBottom();
    return row;
  }

  // "- " 로 시작하는 줄은 목록으로 표시
  function renderLines(lines) {
    const frag = document.createDocumentFragment();
    let list = null;
    (Array.isArray(lines) ? lines : [lines]).forEach((line) => {
      if (line.startsWith("- ")) {
        if (!list) {
          list = el("ul");
          frag.appendChild(list);
        }
        list.appendChild(el("li", null, line.slice(2)));
      } else {
        list = null;
        frag.appendChild(el("p", null, line));
      }
    });
    return frag;
  }

  function emergencyBox() {
    const box = el("div", "alert");
    box.appendChild(el("p", null, "증상이 심하거나 갑자기 생겼다면 즉시 연락하세요."));
    const actions = el("div", "alert-actions");
    const call = el("a", null, `🚨 ${META.emergency_phone} 전화`);
    call.href = `tel:${META.emergency_phone}`;
    actions.appendChild(call);
    if (META.ward_phone) {
      const ward = el("a", "secondary", `📞 ${META.ward_label || "병동"} 전화`);
      ward.href = `tel:${META.ward_phone}`;
      actions.appendChild(ward);
    }
    box.appendChild(actions);
    return box;
  }

  function chipList(chips, layout) {
    const wrap = el("div", layout === "grid" ? "chips grid" : "chips");
    chips.forEach((c) => {
      const btn = el("button", `chip ${c.variant || ""} ${c.done ? "done" : ""}`.trim(), c.label);
      btn.type = "button";
      btn.addEventListener("click", c.action);
      wrap.appendChild(btn);
    });
    return wrap;
  }

  // ---------- 메시지 출력 ----------
  function userSay(text) {
    addRow("user", el("div", "bubble", text));
  }

  // 봇 메시지는 순서대로 출력되도록 큐에 쌓음
  let queue = Promise.resolve();
  function botSay(opts) {
    queue = queue.then(
      () =>
        new Promise((resolve) => {
          const typing = el("div", "bubble typing");
          typing.append(el("span"), el("span"), el("span"));
          const typingRow = addRow("bot", typing);

          setTimeout(() => {
            typingRow.remove();
            const bubble = el("div", "bubble");
            if (opts.title) bubble.appendChild(el("h2", "bubble-title", opts.title));
            if (opts.lines) bubble.appendChild(renderLines(opts.lines));
            if (opts.image) {
              const img = el("img");
              img.src = `static/images/${opts.image}`;
              img.alt = opts.title || "";
              img.addEventListener("load", scrollToBottom);
              bubble.appendChild(img);
            }
            if (opts.emergency) bubble.appendChild(emergencyBox());

            const row = addRow("bot", bubble);
            if (opts.chips && opts.chips.length) row.appendChild(chipList(opts.chips, opts.layout));
            scrollToBottom();
            resolve();
          }, TYPING_DELAY);
        })
    );
    return queue;
  }

  // ---------- 대화 흐름 ----------
  const menuChip = { label: "☰ 전체 메뉴", variant: "ghost", action: () => choose("전체 메뉴", showMenu) };

  function choose(label, fn) {
    userSay(label);
    fn();
  }

  function showMenu(intro) {
    botSay({
      lines: [intro || "어떤 내용이 궁금하세요? 아래에서 골라주세요."],
      layout: "grid",
      chips: DATA.categories.map((cat) => ({
        label: `${cat.icon} ${cat.title}${isCatDone(cat) ? " ✓" : ""}`,
        done: isCatDone(cat),
        action: () => choose(cat.title, () => showCategory(cat)),
      })),
    });
  }

  function showCategory(cat) {
    botSay({
      title: `${cat.icon} ${cat.title}`,
      lines: [cat.description || "궁금한 항목을 골라주세요."],
      chips: [
        ...cat.topics.map((t) => ({
          label: `${t.title}${viewed.has(t.id) ? " ✓" : ""}`,
          done: viewed.has(t.id),
          action: () => choose(t.title, () => showTopic(t.id)),
        })),
        menuChip,
      ],
    });
  }

  function showTopic(topicId) {
    const { cat, topic } = topicMap.get(topicId);
    markViewed(topic.id);

    const chips = [];
    const next = cat.topics.find((t) => !viewed.has(t.id));
    if (next) {
      chips.push({ label: `다음: ${next.title} ›`, variant: "accent", action: () => choose(next.title, () => showTopic(next.id)) });
    }
    chips.push({ label: `‹ ${cat.title} 목록`, action: () => choose(`${cat.title} 목록`, () => showCategory(cat)) });
    chips.push(menuChip);

    botSay({
      title: topic.title,
      lines: topic.answer,
      image: topic.image,
      emergency: topic.emergency,
      chips,
    }).then(checkCompletion);
  }

  function checkCompletion() {
    if (completionShown || !isAllDone()) return;
    completionShown = true;
    const chips = [];
    if (META.survey_url) {
      chips.push({
        label: "📝 만족도 설문하기",
        variant: "accent",
        action: () => window.open(META.survey_url, "_blank", "noopener"),
      });
    }
    chips.push(menuChip);
    botSay({
      title: "🎉 필수 교육을 모두 확인하셨어요!",
      lines: [
        "퇴원 후에도 궁금한 내용이 생기면 언제든 다시 확인하세요.",
        META.survey_url ? "더 나은 교육을 위해 짧은 설문에 참여해 주세요." : "",
      ].filter(Boolean),
      chips,
    });
  }

  // ---------- 키워드 검색 ----------
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, "");

  function matchScore(query, terms) {
    let score = 0;
    terms.map(norm).forEach((t) => {
      if (!t) return;
      if (query === t) score = Math.max(score, 3);
      else if (query.includes(t)) score = Math.max(score, 2);
      else if (query.length >= 2 && t.includes(query)) score = Math.max(score, 1);
    });
    return score;
  }

  function search(text) {
    const q = norm(text);
    if (!q) return;

    const results = [];
    topicMap.forEach(({ cat, topic }) => {
      let score = matchScore(q, [topic.title, ...(topic.keywords || [])]);
      if (score && topic.emergency) score += 0.5; // 응급 항목 우선
      if (score) results.push({ cat, topic, score });
    });
    results.sort((a, b) => b.score - a.score);

    if (results.length === 1 || (results.length > 1 && results[0].score > results[1].score)) {
      return showTopic(results[0].topic.id);
    }
    if (results.length > 1) {
      return botSay({
        lines: ["관련된 항목이 여러 개 있어요. 골라주세요."],
        chips: [
          ...results.slice(0, 6).map(({ topic }) => ({
            label: topic.title,
            action: () => choose(topic.title, () => showTopic(topic.id)),
          })),
          menuChip,
        ],
      });
    }

    const cat = DATA.categories.find((c) => matchScore(q, [c.title, ...(c.keywords || [])]) > 0);
    if (cat) return showCategory(cat);

    showMenu("죄송해요, 해당 내용을 찾지 못했어요. 아래 메뉴에서 골라주세요.");
  }

  // ---------- 이벤트 ----------
  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = "";
    userSay(text);
    search(text);
  });

  document.getElementById("btn-menu").addEventListener("click", () => choose("전체 메뉴", showMenu));

  document.getElementById("btn-home").addEventListener("click", () => {
    chatEl.innerHTML = "";
    start();
  });

  const fontBtn = document.getElementById("btn-font");
  function applyFont(large) {
    document.body.classList.toggle("large", large);
    fontBtn.setAttribute("aria-pressed", String(large));
  }
  applyFont(storage.get(STORAGE_FONT, false));
  fontBtn.addEventListener("click", () => {
    const large = !document.body.classList.contains("large");
    applyFont(large);
    storage.set(STORAGE_FONT, large);
  });

  // ---------- 시작 ----------
  function start() {
    botSay({ lines: DATA.welcome });
    showMenu();
  }

  updateProgress();
  start();
})();
