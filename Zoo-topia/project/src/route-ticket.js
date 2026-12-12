async function art(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
function textFit(g, value, x, y, width, size, weight = 600) {
  let n = size;
  g.font = weight + " " + n + "px system-ui";
  while (n > 16 && g.measureText(value).width > width) {
    n--;
    g.font = weight + " " + n + "px system-ui";
  }
  g.fillText(value, x, y);
}
export async function saveRouteTicket(ticket, places) {
  const canvas = document.createElement("canvas");
  canvas.width = 1360;
  canvas.height = 620;
  const ctx = canvas.getContext("2d");
  const image = await art("/rebuilt/atlas/park.webp");
  const stops = ticket.stops.map((id) => places[id]);
  const icons = await Promise.all(
    stops.map((l) => art("/icons/" + l.icon + ".svg")),
  );
  // Keep the original map proportions inside the rounded ticket illustration.
  ctx.fillStyle = "#eee0c0";
  ctx.fillRect(0, 0, 1360, 620);
  ctx.fillStyle = "#fff7e5";
  ctx.beginPath();
  ctx.roundRect(18, 18, 1324, 584, 36);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(47, 48, 430, 524, 23);
  ctx.clip();
  const sourceWidth = Math.min(image.width, (image.height * 430) / 524),
    sourceHeight = (sourceWidth * 524) / 430;
  ctx.drawImage(
    image,
    (image.width - sourceWidth) / 2,
    (image.height - sourceHeight) / 2,
    sourceWidth,
    sourceHeight,
    47,
    48,
    430,
    524,
  );
  const shade = ctx.createLinearGradient(0, 431, 0, 572);
  shade.addColorStop(0, "#173d3600");
  shade.addColorStop(1, "#163d36eb");
  ctx.fillStyle = shade;
  ctx.fillRect(47, 431, 430, 141);
  ctx.fillStyle = "#fff4d9";
  ctx.font = "bold 38px system-ui";
  ctx.fillText("风铃谷 · Ding-Dong Valley", 71, 536, 382);
  ctx.restore();
  ctx.strokeStyle = "#cbbc9e";
  ctx.setLineDash([7, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(511, 32);
  ctx.lineTo(511, 587);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#557469";
  ctx.font = "600 25px system-ui";
  ctx.fillText("我的游园票", 552, 95);
  ctx.fillStyle = "#254c40";
  textFit(ctx, ticket.name, 550, 174, 736, 54, 700);
  const x0 = 582,
    y0 = 229,
    dx = 377,
    dy = 94;
  stops.forEach((s, i) => {
    const x = x0 + Math.floor(i / 3) * dx,
      y = y0 + (i % 3) * dy;
    if (i % 3 !== 0) {
      ctx.strokeStyle = "#baa977";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y - dy + 27);
      ctx.lineTo(x, y - 27);
      ctx.stroke();
    }
    ctx.fillStyle = ["#d8e4ce", "#efdbb8", "#cfdfe5"][i % 3];
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, 2 * Math.PI);
    ctx.fill();
    ctx.drawImage(icons[i], x - 14, y - 14, 28, 28);
    ctx.fillStyle = "#577765";
    ctx.font = "17px system-ui";
    ctx.fillText("第 " + (i + 1) + " 站", x + 42, y - 6);
    ctx.fillStyle = "#2c4a3b";
    textFit(ctx, s.name, x + 41, y + 25, 281, 26, 650);
  });
  ctx.fillStyle = "#677b6a";
  ctx.font = "24px system-ui";
  ctx.fillText(
    new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(ticket.at),
    552,
    549,
  );
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("ticket");
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = ticket.name.replace(/[\\/:*?"<>|]/g, "") + "-游园票.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
