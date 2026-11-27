// Minimal PT 서비스 워커: 앱 셸을 캐시해 오프라인에서도 열리게 한다.
// 사용자 데이터는 localStorage 에 있으므로 여기서는 정적 파일만 다룬다.
// 빌드할 때 vite.config.ts 의 swPrecache 플러그인이 아래 두 자리표시를 채운다.
//  - BUILD: 빌드마다 바뀌는 값 → 새 버전이 나오면 옛 캐시를 지운다
//  - PRECACHE: 빌드 결과물 전체(JS·CSS·아이콘). 처음 방문 직후 오프라인이 돼도 화면이 열린다
const BUILD = "02953e7f2e";
const PRECACHE = ["/minimal-pt-app/","/minimal-pt-app/assets/Body3D-DAUz88jl.js","/minimal-pt-app/assets/CardioForm-DMyOOFbz.js","/minimal-pt-app/assets/GuideCardio-CRZ18gsF.js","/minimal-pt-app/assets/Stats-BeKXB10A.js","/minimal-pt-app/assets/Wiki-BWgdcMnH.js","/minimal-pt-app/assets/backup-B4Zw16KZ.js","/minimal-pt-app/assets/engine-JfC7w56v.js","/minimal-pt-app/assets/esm-1tJSiCxy.js","/minimal-pt-app/assets/esm-CUdAHVnr.js","/minimal-pt-app/assets/esm-Ciff9umr.js","/minimal-pt-app/assets/index-Cx1P9Cea.js","/minimal-pt-app/assets/index-pQ85YBd9.css","/minimal-pt-app/assets/rolldown-runtime-BCiCTKAo.js","/minimal-pt-app/assets/src-BmUdCsRu.js","/minimal-pt-app/assets/stage-B3EPPQ0C.js","/minimal-pt-app/assets/web-Bm6vrEVZ.js","/minimal-pt-app/assets/web-BqfMHG3E.js","/minimal-pt-app/assets/web-CJMeysaP.js","/minimal-pt-app/assets/wiki-NwudtYHx.js","/minimal-pt-app/icon.svg","/minimal-pt-app/icons/icon-180.png","/minimal-pt-app/icons/icon-192.png","/minimal-pt-app/icons/icon-512.png","/minimal-pt-app/icons/icon-maskable-512.png","/minimal-pt-app/manifest.webmanifest"];
const CACHE = `minimal-pt-${BUILD}`;
// 사이트가 하위 경로(GitHub Pages 의 /minimal-pt-app/ 등)에 있어도 맞도록 서비스 워커 위치를 기준으로 삼는다
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('minimal-pt-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(`${BASE}api/`)) return;

  if (req.mode === 'navigate') {
    // 화면 이동: 네트워크 우선, 실패하면 캐시된 셸
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(BASE, copy));
          }
          return res;
        })
        .catch(() => caches.match(BASE, { ignoreVary: true }).then((r) => r || Response.error())),
    );
    return;
  }

  // 정적 파일: 캐시 먼저 주고 뒤에서 갱신. 쿼리 문자열이나 Vary(Origin) 헤더가 달라도 같은 파일로 본다
  // (스크립트는 crossorigin 요청이라 Origin 헤더가 붙어, Vary 를 따지면 캐시가 맞지 않는다)
  event.respondWith(
    caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
