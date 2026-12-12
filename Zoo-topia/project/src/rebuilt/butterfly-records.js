export const butterflyKinds = [
  {
    id: "monarch",
    name: "帝王蝶",
    plant: "马利筋",
    tint: 0xe48c3c,
    clues: [
      "奶油色的小卵上有一条条细棱。",
      "黑、黄、白三色环纹绕过幼虫的背。",
      "绿蛹倒挂在枝上，边缘有一圈金点。",
      "橙色翅膀上有黑色翅脉，黑边镶着白点。",
    ],
  },
  {
    id: "swallow",
    name: "黑凤蝶",
    plant: "茴香",
    tint: 0x3f3439,
    clues: [
      "黄色的小圆卵藏在茴香细叶旁。",
      "绿色幼虫身上有黑带，黑带间点着黄斑。",
      "蛹贴着枝，一根细丝托住它的身体。",
      "黑翅上有两列黄斑，后翅拖着一对小尾巴。",
    ],
  },
];
export const lifeStages = ["卵", "幼虫", "蛹", "成蝶"];
export const butterflyShot = (kind, step) =>
  "wing" + butterflyKinds[kind].id + step;
export const butterflyPostcards = Object.fromEntries(
  butterflyKinds.flatMap((k, i) =>
    lifeStages.map((stage, j) => [
      butterflyShot(i, j),
      [
        "zoo-topia.butterfly." + k.id + "." + j + ".v1",
        k.name + " · " + stage,
        k.clues[j],
      ],
    ]),
  ),
);
