export const flowerPictures = ["sunflower", "tulip", "bells"];

export function flowerTool(picture, caption) {
  return '<img class="flower-picture" src="/rebuilt/flower-tools/' + picture +
    '.webp" alt="" draggable="false"><span>' + caption + '</span>';
}
