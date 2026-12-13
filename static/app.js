const $ = (s) => document.getElementById(s);
const tabs = [
  "Strateji",
  "Sosyal medya",
  "Reklam",
  "Video",
  "Görsel",
  "30 günlük plan",
  "Kaynaklar",
  "Kontrol",
];
let current,
  tab = 0;
function el(parent, tag, value, cls) {
  let e = document.createElement(tag);
  if (value != null) e.textContent = value;
  if (cls) e.className = cls;
  parent.append(e);
  return e;
}
function card(root, title, content) {
  const box = el(root, "div", null, "card"),
    head = el(box, "div", null, "row");
  el(head, "h3", title);
  if (root === $("content")) {
    const btn = el(head, "button", "Kopyala");
    btn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(content);
        btn.textContent = "Kopyalandı ✓";
      } catch {
        btn.textContent = "Metni seçerek kopyala";
      }
    };
  }
  el(box, "p", content);
  if (root === $("content")) tools(box, title, content);
  return box;
}
function download(body, file, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function csv() {
  const fields = ["day", "channel", "topic", "idea"];
  const escape = (v) =>
    '"' +
    String(v)
      .replace(/^[\s]*[=+@-]/, (m) => "'" + m)
      .replaceAll('"', '""') +
    '"';
  download(
    "\uFEFFGün;Kanal;Tema;İçerik\n" +
      current.calendar
        .map((d) => fields.map((k) => escape(d[k])).join(";"))
        .join("\n"),
    "takvim.csv",
    "text/csv",
  );
}
function render(i, root, print = false, offset = 0) {
  let { brief: b, copy: c, calendar, source } = current;
  if (i === 6 || i === 7) extra(i, root);
  if (i === 0) {
    if (!print) card(root, "Slogan", c.slogan);
    if (print) {
      el(root, "small", "CONTENTFORGE AI    /    " + source);
      el(root, "h1", b.brand);
      el(root, "h2", c.slogan);
      if (current.example) el(root, "img", null, "cover").src = "robot.png";
    }
    card(root, "Ürün ve hedef kitle", b.product + "\n" + b.audience);
    card(root, "Kampanya yaklaşımı", c.strategy);
    card(root, "Üslup ve eylem çağrısı", b.tone + " · " + b.cta);
  }
  if (i === 1) {
    c.instagram.forEach((s, j) => card(root, "Instagram 0" + (j + 1), s));
    card(root, "LinkedIn", c.linkedin);
  }
  if (i === 2) c.ads.forEach((s, j) => card(root, "Reklam 0" + (j + 1), s));
  if (i === 3) {
    c.video.forEach((s, j) => card(root, "Sahne 0" + (j + 1), s));
    card(root, "Seslendirme taslağı", c.voice);
  }
  if (i === 4) {
    c.prompts.forEach((s, j) => card(root, "Görsel promptu 0" + (j + 1), s));
    if (current.example)
      el(
        card(
          root,
          "Ürün ekranı",
          "Kapaktaki robot AI ile oluşturulmuş temsili görseldir. Aşağıdaki ekran FleetMind simülasyonundan alınmıştır.",
        ),
        "img",
      ).src = "fleet.png";
  }
  if (i === 5) {
    const box = el(root, "div", null, "card");
    if (!print) el(box, "button", "CSV indir ↓").onclick = csv;
    calendar.slice(offset, print ? offset + 15 : 30).forEach((d) => {
      const row = el(box, "div", null, "day");
      [
        String(d.day).padStart(2, "0"),
        d.channel,
        d.topic + " · " + d.idea,
      ].forEach((v) => el(row, "span", v));
    });
  }
}
function draw() {
  $("content").replaceChildren();
  $("tabs").replaceChildren();
  tabs.forEach((s, i) => {
    el($("tabs"), "button", s, i === tab ? "active" : "").onclick = () => {
      tab = i;
      draw();
    };
  });
  render(tab, $("content"));
}
function update(data, example = data.example || false, active = 0) {
  current = { ...data, example };
  tab = active;
  const b = current.brief;
  $("banner").style.borderLeft = "7px solid " + (b.color || "#714bd4");
  const st = data.stats || {};
  $("metrics").textContent = [
    data.id ? "Sürüm #" + data.id : "Örnek",
    b.language || "TR",
    (data.refs || []).length + " kaynak parçası",
    st.seconds != null ? st.seconds + " sn" : "",
    st.tokens != null
      ? st.inputs + " giriş · " + st.tokens + " çıkış tokenı"
      : "",
  ]
    .filter(Boolean)
    .join("    /    ");
  $("source").textContent = data.source;
  $("hero").hidden = !example;
  $("brand").textContent = b.brand;
  $("slogan").textContent = data.copy.slogan;
  $("report").replaceChildren();
  for (const i of [0, 1, 2, 3, 4, 5, 6]) {
    const sec = el($("report"), "section");
    if (i)
      el(
        sec,
        "h2",
        tabs[Math.min(5, i)] +
          (i >= 5 ? (i === 5 ? " · 01–15" : " · 16–30") : ""),
      );
    render(Math.min(i, 5), sec, true, i === 6 ? 15 : 0);
  }
  if (data.refs?.length) {
    let sec = el($("report"), "section");
    el(sec, "h2", "Kaynak eşleşmeleri");
    extra(6, sec);
  }
  draw();
}
const form = $("form"),
  field = (k) => form.elements.namedItem(k);
let doc = "",
  filename = "",
  loading = false,
  timeout;
function notice(text) {
  clearTimeout(timeout);
  $("notice").hidden = !text;
  $("notice").textContent = text;
  if (!loading) timeout = setTimeout(() => ($("notice").hidden = true), 7000);
}
async function job(fn) {
  if (loading) return;
  loading = true;
  $("go").disabled = true;
  notice("İşleniyor…");
  try {
    await fn();
    loading = false;
    notice("");
  } catch (e) {
    loading = false;
    notice(e.message);
    $("msg").textContent = e.message;
  } finally {
    $("go").disabled = false;
  }
}
async function api(path, body) {
  const file = body instanceof FormData;
  const res = await fetch(
    path,
    body
      ? {
          method: "POST",
          headers: file ? {} : { "Content-Type": "application/json" },
          body: file ? body : JSON.stringify(body),
        }
      : {},
  );
  const obj = await res.json();
  if (!res.ok)
    throw Error(
      typeof obj.detail === "string"
        ? obj.detail
        : "Alan uzunluklarını ve model ayarlarını kontrol edin.",
    );
  return obj;
}
function pop(title) {
  $("caption").textContent = title;
  $("body").replaceChildren();
  $("modal").showModal();
  return $("body");
}
$("close").onclick = () => $("modal").close();
function setDoc(id = "", name = "") {
  doc = id;
  filename = name;
  $("filemsg").textContent = name || "İsteğe bağlı";
  $("remove").hidden = !id;
  $("pdf").value = "";
}
$("remove").onclick = () => setDoc();
$("pdf").onchange = () => {
  const file = $("pdf").files[0];
  if (!file) return;
  setDoc();
  job(async () => {
    const f = new FormData();
    f.append("file", file);
    const o = await api("/pdf", f);
    setDoc(o.doc, file.name);
    $("filemsg").textContent += " · " + o.count + " parça";
    $("method").value = "ollama";
    $("check").hidden = false;
  });
};
function setModel(m) {
  if (![...$("model").options].some((x) => x.value === m))
    el($("model"), "option", m);
  $("model").value = m;
}
function restore(data) {
  form.reset();
  const b = data.brief;
  for (const [k, v] of Object.entries(b)) {
    if (k === "features") v.forEach((s, i) => (field("f" + i).value = s));
    else if (field(k) && k !== "model") field(k).value = v;
  }
  setDoc(b.doc, b.filename);
  $("method").value = "ollama";
  if (b.model) setModel(b.model);
  $("temp").textContent = field("temperature").value;
  $("msg").textContent = "";
  update(data);
  check();
}
async function check() {
  $("check").hidden = $("method").value !== "ollama";
  if ($("check").hidden) return;
  try {
    const info = await api("/model");
    const prev = $("model").value;
    $("model").replaceChildren();
    info.names.forEach((m) => el($("model"), "option", m));
    setModel(
      info.names.includes(prev)
        ? prev
        : info.found
          ? info.model
          : info.names[0] || info.model,
    );
    $("modelInfo").textContent = info.names.length
      ? "✓ Ollama · " + info.names.length + " model"
      : "Model bulunamadı";
  } catch (e) {
    $("modelInfo").textContent = e.message;
  }
}
$("method").onchange = check;
$("refresh").onclick = check;
$("theme").onclick = () => document.body.classList.toggle("night");
$("sample").onclick = () => job(async () => restore({...await api("/example"),example:true}));
$("history").onclick = () =>
  job(async () => {
    let list = await api("/history"),
      box = pop("Kampanya geçmişi");
    if (!list.length)
      el(box, "p", "Henüz kayıt yok. Oluşturduğunuz sürümler burada görünür.");
    list.forEach((r) => {
      el(
        box,
        "button",
        "#" +
          r.id +
          " · " +
          r.brand +
          " / " +
          new Date(r.stamp.replace(" ", "T") + "Z").toLocaleString("tr-TR"),
        "entry",
      ).onclick = () =>
        job(async () => {
          const data = await api("/history/" + r.id);
          $("modal").close();
          restore(data);
        });
    });
  });
form.oninput = () => {
  $("temp").textContent = field("temperature").value;
  $("msg").textContent = "Ayarlar yeni üretimde uygulanır.";
};
function options() {
  return {
    model: $("model").value,
    temperature: +field("temperature").value,
    limit: +field("limit").value,
  };
}
form.onsubmit = (e) => {
  e.preventDefault();
  job(async () => {
    let b = Object.fromEntries(new FormData(form));
    Object.assign(b, options(), {
      doc,
      filename,
      features: [b.f0, b.f1, b.f2],
    });
    if ($("method").value === "offline") b.language = "TR";
    const result = await api("/generate/" + $("method").value, b);
    update(result);
    $("msg").textContent = "Kampanya kaydedildi.";
    $("banner").scrollIntoView();
  });
};
function extra(i, root) {
  if (i === 6) {
    if (!current.refs?.length) {
      el(
        root,
        "p",
        "Bu çıktıya bağlı kaynak yok. PDF seçip Ollama ile yeni kampanya oluşturun.",
      );
      return;
    }
    el(
      root,
      "p",
      current.brief.filename +
        " · Modele gönderilen bölümler. İddiaları yayın öncesinde kontrol edin.",
    );
    current.refs.forEach((r) =>
      card(root, "Sayfa " + r.page + " · Benzerlik " + r.score, r.text),
    );
  } else {
    const c = current.copy,
      all = Object.values(c).flat().join(" "),
      numbers = [...new Set(all.match(/\d+(?:[.,]\d+)?%?/g) || [])];
    card(
      root,
      "Editoryal kontrol · kurallı analiz",
      [
        "Eylem çağrısı birebir geçiyor mu? " +
          (all.includes(current.brief.cta) ? "Evet" : "Kontrol edin"),
        "Benzersiz Instagram metni: " + new Set(c.instagram).size + "/3",
        "Instagram uzunlukları: " +
          c.instagram.map((x) => x.length).join(" / ") +
          " karakter",
        "Seslendirme: yaklaşık " +
          Math.round(c.voice.split(/\s+/).length / 2.3) +
          " sn",
        "Kontrol edilecek sayılar: " + (numbers.join(", ") || "yok"),
      ].join("\n"),
    );
  }
}
function tools(box, title, text) {
  const pairs = {
    Slogan: "slogan",
    "Kampanya yaklaşımı": "strategy",
    Instagram: "instagram",
    LinkedIn: "linkedin",
    Reklam: "ads",
    Sahne: "video",
    "Seslendirme taslağı": "voice",
    "Görsel promptu": "prompts",
  };
  const key = pairs[title.replace(/ 0\d$/, "")];
  if (!key) return;
  const i = +(title.match(/ 0(\d)$/)?.[1] || 1) - 1;
  const row = el(box, "div", null, "tools");
  el(row, "button", "Düzenle").onclick = () => {
    const dialog = pop(title),
      input = el(dialog, "textarea");
    input.rows = 10;
    input.maxLength = 1800;
    input.value = text;
    el(dialog, "button", "Yeni sürüm kaydet", "primary").onclick = () =>
      job(async () => {
        const d = structuredClone(current);
        if (Array.isArray(d.copy[key])) d.copy[key][i] = input.value;
        else d.copy[key] = input.value;
        const result = await api("/save", d);
        $("modal").close();
        update(result, result.example, tab);
      });
  };
  el(row, "button", "↻ Ollama ile yenile").onclick = () =>
    job(async () => {
      const d = structuredClone(current);
      Object.assign(d.brief, options());
      const result = await api("/rewrite/" + key + "/" + i, d);
      update(result, result.example, tab);
    });
  if (key === "instagram")
    el(row, "button", "Önizle").onclick = () => {
      const p = pop("Instagram önizlemesi");
      el(p, "h3", current.brief.brand);
      if (current.example) el(p, "img").src = "robot.png";
      else {
        const poster = el(p, "div", current.copy.slogan, "poster");
        poster.style.background = current.brief.color;
      }
      el(p, "p", text);
    };
  if (key === "prompts")
    el(row, "button", "Görsel üret").onclick = () =>
      job(async () => {
        const models = await api("/checkpoints");
        if (!models.length) throw Error("SD 1.5 checkpoint ekleyin.");
        const p = pop("ComfyUI · SD 1.5");
        el(p, "p", text);
        const s = el(p, "select");
        models.forEach((m) => el(s, "option", m));
        el(p, "button", "512 × 640 PNG oluştur", "primary").onclick = () =>
          job(async () => {
            const res = await fetch("/image", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ model: s.value, prompt: text }),
            });
            if (!res.ok) {
              el(p, "p", (await res.json()).detail);
              return;
            }
            const url = URL.createObjectURL(await res.blob());
            el(p, "img").src = url;
            const a = el(p, "a", "PNG indir");
            a.href = url;
            a.download = "ContentForge.png";
          });
      });
}
$("print").onclick = () => window.print();
$("save").onclick = () =>
  download(
    JSON.stringify(current, null, 2),
    "kampanya.json",
    "application/json",
  );
$("sample").click();
