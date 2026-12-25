// /station と /station/<駅> の、タイトルと共有用の情報を差し替える（Cloudflare Pages Functions）
// SNSの読み取りは js/index.js を動かさないので、HTMLを返す時点で入れておく。
// 画面を開いたあとのタイトルは js/index.js の updateTitle() で変える（文言はそろえること）

let stationNames;   // 駅のid → 駅名。data.js から一度だけ読む

async function loadStationNames(env, url) {
  const data = await (await env.ASSETS.fetch(new URL('/data.js', url))).text();
  return new Map([...data.matchAll(/"id":\s*"([^"]+)",\s*"name":\s*"([^"]+)"/g)].map(m => [m[1], m[2]]));
}

export async function onRequestGet({ env, params, request }) {
  const url = new URL(request.url);
  if (params.id?.[0] === 'akanabe') return Response.redirect(new URL('/station/akabane', url), 301);   // 以前のつづり
  const page = await env.ASSETS.fetch(new URL('/', url));

  let id, name;
  try {
    stationNames ||= await loadStationNames(env, url);
    id = params.id?.[0];
    name = stationNames.get(id);
  } catch (error) {
    console.error(error);   // 駅名が読めなくても、ページは表示する
  }

  const title = `${name ? `${name}の終電` : '駅ごとの終電'}｜東京終電マップ`;
  const description = name
    ? `${name}から出る終電を「時間」で可視化。どの路線にいつまで乗れるかがひと目でわかります（平日・土休日ダイヤ）`
    : '駅を選んで、終電を「時間」で可視化。どの路線にいつまで乗れるかがひと目でわかります（平日・土休日ダイヤ）';
  const setContent = value => ({ element: el => { el.setAttribute('content', value); } });

  const response = new HTMLRewriter()
    .on('title', { element: el => { el.setInnerContent(title); } })
    .on('meta[property="og:title"], meta[name="twitter:title"]', setContent(title))
    .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', setContent(description))
    .on('meta[property="og:type"]', {
      element: el => {
        el.after(`<meta property="og:url" content="${url.origin}${name ? `/station/${id}` : '/station'}">`, { html: true });
      }
    })
    .transform(page);
  response.headers.delete('etag');   // 元のHTMLのものなので使えない
  return response;
}
