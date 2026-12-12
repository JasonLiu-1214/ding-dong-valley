async function imageAt(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

// Render a portable keepsake with its reply. All artwork is from the local park.
export async function printLetter(letter, scene, seals) {
  const [photo, ...icons] = await Promise.all([
    imageAt("/rebuilt/game-covers/" + letter.scene + ".webp"),
    ...letter.marks.map((mark) => imageAt("/icons/" + mark.seal + ".svg")),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 570;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fffaec";
  c.fillRect(0, 0, 960, 570);
  c.save();
  c.beginPath();
  c.rect(0, 0, 960, 480);
  c.clip();
  for (let x = -480; x < 980; x += 48) {
    c.strokeStyle = x % 96 === 0 ? "#aa5e52" : "#558586";
    c.lineWidth = 15;
    c.beginPath();
    c.moveTo(x, 480);
    c.lineTo(x + 480, 0);
    c.stroke();
  }
  c.fillStyle = "#fcf3dc";
  c.fillRect(10, 10, 940, 460);
  c.save();
  c.translate(269, 240);
  c.rotate(-Math.PI / 60);
  c.fillStyle = "#fffdf4";
  c.fillRect(-236, -195, 472, 390);
  // Match object-fit: cover in the on-screen card.
  const cropW = (photo.height * 458) / 376;
  c.drawImage(
    photo,
    (photo.width - cropW) / 2,
    0,
    cropW,
    photo.height,
    -229,
    -188,
    458,
    376,
  );
  c.restore();
  c.fillStyle = "#415542";
  c.font = 'bold 31px "Songti SC",serif';
  c.fillText("给溪边的小兔", 573, 259);
  c.font = '24px "Songti SC",serif';
  c.fillText("兔芽寄", 573, 312);
  c.strokeStyle = "#c5b993";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(573, 331);
  c.lineTo(888, 331);
  c.stroke();
  c.save();
  c.translate(812, 78);
  c.rotate(0.08);
  c.strokeStyle = "#ab765c";
  c.lineWidth = 3;
  c.setLineDash([4, 4]);
  c.strokeRect(-66, -26, 132, 49);
  c.fillStyle = "#925c43";
  c.font = 'bold 23px "Songti SC",serif';
  c.fillText("兔芽邮局", -47, 8);
  c.restore();
  for (const [i, mark] of letter.marks.entries()) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 100;
    const ink = tile.getContext("2d");
    ink.drawImage(icons[i], 0, 0, 100, 100);
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = seals[mark.seal][1];
    ink.fillRect(0, 0, 100, 100);
    c.save();
    c.translate(10 + mark.x * 9.4, 10 + mark.y * 4.6);
    c.rotate(-Math.PI / 15);
    c.drawImage(tile, -47, -47, 94, 94);
    c.restore();
  }
  c.restore();
  c.fillStyle = "#425b4a";
  c.font = '26px "Songti SC",serif';
  c.textAlign = "center";
  c.fillText("“" + scene.reply + "”", 480, 535, 900);
  return canvas.toDataURL("image/jpeg", 0.9);
}
