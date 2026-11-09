import Taro from "@tarojs/taro";
import {calendar} from "./lunar-calendar";

export interface CalendarDate {day: string; date: string; weekday: string; lunar: string}
export interface CalendarPhoto {src: string; background: string; local: boolean}
type PosterRect = {type: "rect"; style: {left: number; top: number; width: number; height: number; backgroundColor: string}};
type PosterImage = {type: "image"; src: string; imgType: 1 | 2; style: {left: number; top: number; width: number; height: number; objectFit?: string}};
type PosterText = {type: "text"; text: string; style: {left: number; top: number; fontSize: number; color: string; textAlign?: "left" | "right"; fontFamily?: string}};
export type PosterItem = PosterRect | PosterImage | PosterText;

export function calendarDate(now: Date): CalendarDate {
  const lunar = calendar.solar2lunar(now.getFullYear(), now.getMonth() + 1, now.getDate());
  return {day: String(now.getDate()), date: `${now.getMonth() + 1}月${now.getDate()}日`,
    weekday: `星期${["日", "一", "二", "三", "四", "五", "六"][now.getDay()]}`,
    lunar: lunar !== -1 && lunar.IMonthCn && lunar.IDayCn ? lunar.IMonthCn + lunar.IDayCn : "农历日期"};
}

function quoteItems(quote: string): PosterText[] {
  const items: PosterText[] = [];
  let line = "", top = 980, completed = 0;
  const item = (text: string): PosterText => ({type: "text", text, style: {left: 204, top, fontSize: 24, color: "#888888"}});
  for (let index = 0; index < quote.length; index++) {
    if (line.length < 8) {line += quote[index]; continue;}
    items.push(item(line)); line = quote[index]; top += 34; completed++;
    if (completed < 2) continue;
    const remaining = quote.slice(index);
    items.push(item(remaining.length > 6 ? remaining.slice(0, 6) + "..." : remaining));
    break;
  }
  // 原版在第三行绘制后还会绘制line，保留同一绘制顺序。
  if (completed < 3 && line) items.push(item(line));
  return items;
}

export function calendarPoster(photo: CalendarPhoto, name: string, quote: string, date: CalendarDate, shareCodeUrl: string): PosterItem[] {
  return [
    {type: "rect", style: {backgroundColor: "#ffffff", left: 0, top: 0, width: 650, height: 1152}},
    ...(photo.src ? [{type: "image" as const, src: photo.background, imgType: photo.local ? 1 as const : 2 as const, style: {left: -30, top: -30, width: 710, height: 1212, objectFit: "cover"}}] : []),
    {type: "rect", style: {backgroundColor: "#ffffff", left: 40, top: 35, width: 570, height: 1072}},
    ...(photo.src ? [{type: "image" as const, src: photo.src, imgType: photo.local ? 1 as const : 2 as const, style: {left: 64, top: 60, width: 522, height: 784, objectFit: "none"}}] : []),
    {type: "text", text: name, style: {left: 85, top: 825, fontSize: 16, color: "#ffffff"}},
    {type: "text", text: date.day, style: {left: 152, top: 960, fontSize: 80, color: "#111111", textAlign: "right", fontFamily: "serif"}},
    {type: "text", text: date.date, style: {left: 150, top: 996, fontSize: 18, color: "#333333", textAlign: "right"}},
    {type: "text", text: date.weekday, style: {left: 150, top: 1021, fontSize: 18, color: "#333333", textAlign: "right"}},
    {type: "text", text: date.lunar, style: {left: 150, top: 1046, fontSize: 18, color: "#333333", textAlign: "right"}},
    {type: "rect", style: {backgroundColor: "#D8D8D8", left: 170, top: 905, width: 2, height: 145}},
    ...quoteItems(quote),
    ...(shareCodeUrl ? [{type: "image" as const, src: shareCodeUrl, imgType: 2 as const, style: {left: 465, top: 945, width: 112, height: 112}}] : []),
  ];
}

export function centerCrop(width: number, height: number, targetWidth: number, targetHeight: number) {
  const ratio = targetWidth / targetHeight;
  if (width / height > ratio) return {x: (width - height * ratio) / 2, y: 0, width: height * ratio, height};
  return {x: 0, y: (height - width / ratio) / 2, width, height: width / ratio};
}

function draw(context: Taro.CanvasContext) {
  return new Promise<void>(resolve => context.draw(false, () => resolve()));
}
function exportCanvas(canvasId: string, width: number, height: number, type: "png" | "jpg", quality: number) {
  return Taro.canvasToTempFilePath({canvasId, x: 0, y: 0, width, height, destWidth: width, destHeight: height, fileType: type, quality});
}

export async function prepareCalendarPhoto(path: string): Promise<CalendarPhoto> {
  let src = path;
  try {
    const image = await Taro.getImageInfo({src: path});
    const crop = centerCrop(image.width, image.height, 522, 784);
    const context = Taro.createCanvasContext("calendarCrop");
    context.clearRect(0, 0, 522, 784);
    context.drawImage(image.path, crop.x, crop.y, crop.width, crop.height, 0, 0, 522, 784);
    await draw(context);
    src = (await exportCanvas("calendarCrop", 522, 784, "jpg", .9)).tempFilePath;
  } catch { /* 原版在裁剪失败时继续使用所选原图。 */ }
  let background = src;
  try {
    const blur = Taro.createCanvasContext("calendarBlur");
    blur.clearRect(0, 0, 325, 576);
    blur.drawImage(src, 0, 0, 325, 576);
    blur.setGlobalAlpha(.08);
    for (let index = 0; index < 25; index++) {
      const x = 30 * (Math.random() - .5), y = 30 * (Math.random() - .5), size = 40 * (Math.random() - .5);
      blur.drawImage(src, x, y, 325 + size, 576 + size);
    }
    await draw(blur);
    background = (await exportCanvas("calendarBlur", 325, 576, "jpg", .7)).tempFilePath;
  } catch { /* 原版在模糊背景生成失败时继续使用前景图。 */ }
  return {src, background, local: true};
}

export function posterPixels(value: number, windowWidth: number, pixelRatio: number) {
  return Math.sign(value) * Math.floor(Math.abs(value) * windowWidth * pixelRatio / 750 + .0001);
}

export async function renderCalendarPoster(items: PosterItem[], windowWidth: number, pixelRatio: number) {
  const downloaded = await Promise.all(items.map(async item => item.type === "image" && item.imgType === 2 ? Taro.getImageInfo({src: item.src}) : null));
  const context = Taro.createCanvasContext("calendarPoster"), px = (value: number) => posterPixels(value, windowWidth, pixelRatio);
  context.clearRect(0, 0, px(650), px(1140));
  items.forEach((item, index) => {
    const style = item.style;
    context.save();
    if (item.type === "rect") {
      context.setFillStyle(item.style.backgroundColor);
      context.fillRect(px(style.left), px(style.top), px(item.style.width), px(item.style.height));
    } else if (item.type === "image") {
      const image = downloaded[index];
      if (image) {
        const crop = centerCrop(image.width, image.height, px(item.style.width), px(item.style.height));
        context.drawImage(image.path, crop.x, crop.y, crop.width, crop.height, px(style.left), px(style.top), px(item.style.width), px(item.style.height));
      } else context.drawImage(item.src, px(style.left), px(style.top), px(item.style.width), px(item.style.height));
    } else {
      context.font = `normal normal ${px(item.style.fontSize)}px ${item.style.fontFamily || "sans-serif"}`;
      context.setFillStyle(item.style.color);
      context.setTextAlign(item.style.textAlign || "left");
      let text = item.text;
      if (context.measureText(text).width > px(600)) {
        let line = "";
        for (let index = 0; index < text.length; index++) {
          line += text[index];
          if (context.measureText(line).width < px(600)) continue;
          text = index < text.length - 1 ? line.slice(0, -1) + "..." : line;
          break;
        }
      }
      context.fillText(text, px(style.left), px(style.top));
    }
    context.restore();
  });
  await draw(context);
  return (await Taro.canvasToTempFilePath({canvasId: "calendarPoster", x: 0, y: 0, fileType: "png", quality: 1})).tempFilePath;
}
