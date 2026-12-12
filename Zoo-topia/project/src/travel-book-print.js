export const covers = [
  { name: "松针绿", paint: "#285d51", paper: "#faf1da" },
  { name: "枫糖红", paint: "#9c4e3f", paper: "#fcf0de" },
  { name: "海水蓝", paint: "#3c687d", paper: "#edf2e9" },
];
function add(doc, parent, tag, label, klass) {
  const el = doc.createElement(tag);
  if (label !== null) el.textContent = label;
  if (klass) el.className = klass;
  parent.append(el);
  return el;
}
export function offlineBook(book, pictures) {
  const doc = document.implementation.createHTMLDocument(book.title),
    cover = covers[book.color] ?? covers[0];
  doc.documentElement.lang = "zh-CN";
  const meta = doc.createElement("meta");
  meta.setAttribute("charset","utf-8");
  doc.head.prepend(meta);
  const viewport = doc.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width,initial-scale=1";
  doc.head.append(viewport);
  add(
    doc,
    doc.head,
    "style",
    `*{box-sizing:border-box}html{background:#e4ddc9;color:#263f35;scroll-behavior:smooth}body{margin:0;font-family:system-ui,sans-serif}main{max-width:860px;margin:auto;padding:24px 12px}section{position:relative;min-height:min(88vh,750px);display:flex;flex-direction:column;justify-content:center;align-items:center;padding:clamp(22px,6vw,64px);margin-bottom:22px;border-radius:6px;background:${cover.paper};box-shadow:0 6px 22px #33291528;break-inside:avoid}img{display:block;max-width:100%;max-height:58vh;object-fit:contain}h1{font-family:Georgia,serif;font-size:clamp(30px,6vw,62px);margin:.45em 0;text-wrap:balance;overflow-wrap:anywhere}.cover{background:${cover.paint};color:#fff3cf;text-align:center;border-left:12px solid #0003}.cover img{border:6px solid #f4dfab;max-height:32vh}.cover p{letter-spacing:.18em;font-size:14px}figure{margin:0;width:100%;display:grid;place-items:center;gap:18px}figcaption{font-family:Georgia,serif;font-size:clamp(18px,3.3vw,27px);text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}nav{margin-top:25px;display:flex;gap:18px;align-items:center;justify-content:center;font-size:14px}a{color:inherit;text-underline-offset:.25em}.num{opacity:.67} @page{size:A5 portrait;margin:0} @media print{html,body,main{background:white;padding:0;margin:0;max-width:none}section{width:148mm;height:209mm;min-height:0;margin:0;break-after:page;border-radius:0;box-shadow:none;print-color-adjust:exact;-webkit-print-color-adjust:exact}section:last-child{break-after:auto}img{max-height:145mm}.cover img{max-height:95mm}nav a{display:none}nav{margin-top:5mm}}`,
  );
  const main = add(doc, doc.body, "main", null);
  const pages = [null, ...book.pages];
  pages.forEach((page, i) => {
    const section = add(doc, main, "section", null, i ? "page" : "cover");
    section.id = "p" + i;
    const item = page ?? book.pages[0];
    const figure = add(doc, section, "figure", null),
      img = add(doc, figure, "img", null);
    img.src = pictures.get(item.id).data;
    img.alt = item.caption || "游园照片";
    if (i) add(doc, figure, "figcaption", page.caption);
    else {
      add(doc, section, "h1", book.title);
      add(doc, section, "p", "风铃谷 · Ding-Dong Valley · 游园绘本");
    }
    const nav = add(doc, section, "nav", null);
    if (i) add(doc, nav, "a", "上一页").setAttribute("href", "#p" + (i - 1));
    add(doc, nav, "span", i ? i + " / " + book.pages.length : "封面", "num");
    add(
      doc,
      nav,
      "a",
      i === book.pages.length ? "回封面" : "下一页",
    ).setAttribute("href", "#p" + (i === book.pages.length ? 0 : i + 1));
  });
  return new Blob(["<!doctype html>\n", doc.documentElement.outerHTML], {
    type: "text/html;charset=utf-8",
  });
}
