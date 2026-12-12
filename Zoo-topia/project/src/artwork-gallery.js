export function attachArtworkGallery(
  container,
  { showPanel, openJournal, riverPost },
) {
  const figures = [...container.querySelectorAll("figure")];
  if (!figures.length) return;
  let previous;
  function showGallery() {
    showPanel(
      "我的作品",
      '<div class="gallery-tools"><button data-back-journal>回到手册</button></div>',
    );
    const body = document.querySelector("#sheetbody");
    body.querySelector("[data-back-journal]").onclick = () => {
      openJournal();
      document.querySelector("[data-show-gallery]")?.focus();
    };
    body.append(container);
    if (previous) previous.focus();
  }
  function view(figure, art) {
    const title = figure.dataset.mailScene ? "小兔的回信" : art.alt;
    showPanel(
      title,
      '<div class="artwork-view"><div data-artwork></div><div class="gallery-tools"><button data-back-gallery>回到作品</button><a class="save-art" aria-disabled="true">保存图片</a></div><span data-save-status role="status"></span></div>',
    );
    const view = document.querySelector(".artwork-view");
    const frame = view.querySelector("[data-artwork]");
    frame.append(art.cloneNode(true));
    const link = view.querySelector(".save-art");
    const back = view.querySelector("[data-back-gallery]");
    back.onclick = showGallery;
    back.focus();
    if (figure.dataset.mailScene) {
      frame.classList.add("river-post");
      const reply = document.createElement("p");
      reply.textContent = figure.querySelector("figcaption").textContent;
      frame.append(reply);
      riverPost
        .picture(figure.dataset.mailScene)
        .then((data) => {
          if (!view.isConnected) return;
          link.href = data;
          link.download = "风铃谷 · Ding-Dong Valley-溪边小兔的回信.jpg";
          link.removeAttribute("aria-disabled");
        })
        .catch(() => {
          view.querySelector("[data-save-status]").textContent =
            "这张回信暂时无法保存为图片";
        });
    } else {
      link.href = art.src;
      link.download = "风铃谷 · Ding-Dong Valley-" + title + ".jpg";
      link.removeAttribute("aria-disabled");
    }
  }
  for (const figure of figures) {
    const art =
      figure.querySelector(".mail-card") || figure.querySelector("img");
    if (!art) continue;
    const expand = document.createElement("button");
    expand.type = "button";
    expand.className = "expand-art";
    expand.setAttribute(
      "aria-label",
      "放大查看" + (art.alt || art.getAttribute("aria-label")),
    );
    art.replaceWith(expand);
    expand.append(art);
    expand.onclick = () => {
      previous = expand;
      view(figure, art);
    };
  }
  const shortcut = document.createElement("button");
  shortcut.type = "button";
  shortcut.dataset.showGallery = "";
  shortcut.className = "show-gallery";
  shortcut.textContent = "我的作品 · " + figures.length;
  shortcut.onclick = () => {
    previous = null;
    showGallery();
  };
  document.querySelector("#sheetbody").prepend(shortcut);
}
