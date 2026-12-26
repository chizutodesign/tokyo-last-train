// 以前のURL（pages.dev）を開いた人を、いまのURLの同じ画面へ送る（# から後ろは、ブラウザが引き継ぐ）。
// 対象のパスは public/_routes.json で画面だけに絞っている。JSや画像は送らない。
import { OLD_HOST, SITE_URL } from '../lib/site.js';

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  // ルーターから来たものまで送り返すと、無限に繰り返す。確認用URLはホストが違うので、そのまま表示する
  if (url.hostname !== OLD_HOST || request.headers.has('x-maps-router')) return next();
  // 恒久（301）にするとブラウザに残って取り消せないので、一時（302）にする
  return Response.redirect(SITE_URL + url.pathname + url.search, 302);
}
