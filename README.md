# AnwapOrg

<div align="center">

```text
▄▀█ █▄░█ █░█ █▀█ █▀█
█▀█ █░▀█ █▄█ █▀█ █▀▀
```

**Каталог фильмов и сериалов с рейтингами Кинопоиск и IMDb**

*Статический сайт на Astro. CSVs на входе — HTML-каталог на выходе.*

</div>

<div align="center">

[![Astro](https://img.shields.io/badge/Astro-6.x-BC52EE?logo=astro&logoColor=white&style=for-the-badge)](https://astro.build)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-06B6D4?logo=tailwindcss&logoColor=white&style=for-the-badge)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org)
[![Node](https://img.shields.io/badge/Node-%E2%89%A5%2022.23.4-339933?logo=node.js&logoColor=white&style=for-the-badge)](https://nodejs.org)
[![Output](https://img.shields.io/badge/Output-Static%20HTML-e63946?style=for-the-badge)](#деплой)
[![Sitemap](https://img.shields.io/badge/Sitemap-on-7ed957?style=for-the-badge)](#seo-и-метаданные)

</div>

<div align="center">

**🌐 Живой сайт:** [anwaporg.com](https://anwaporg.com) · **Язык:** 🇷🇺 ru · **Тема:** тёмный «кинотеатр»

</div>

---

## Оглавление

1. [Проект в двух словах](#проект-в-двух-словах)
2. [Архитектура](#архитектура)
3. [Стек технологий](#стек-технологий)
4. [Структура репозитория](#структура-репозитория)
5. [Маршруты и страницы](#маршруты-и-страницы)
6. [Данные: CSV → HTML](#данные-csv--html)
7. [Каталог в цифрах](#каталог-в-цифрах)
8. [Дизайн-система](#дизайн-система)
9. [SEO и метаданные](#seo-и-метаданные)
10. [Производительность](#производительность)
11. [Быстрый старт](#быстрый-старт)
12. [Добавление контента](#добавление-контента)
13. [Деплой](#деплой)
14. [Безопасность](#безопасность)
15. [Ограничения и техдолг](#ограничения-и-техдолг)
16. [Дорожная карта](#дорожная-карта)
17. [Соглашения разработки](#соглашения-разработки)
18. [Правовая информация](#правовая-информация)

> **Статус:** README составлен по актуальному состоянию исходников (декабрь 2026). Все цифры ниже получены прогоном загрузчиков `loadMovies()` / `loadSerials()` по реальным CSV.

---

## Проект в двух словах

AnwapOrg — **полностью статический** каталог кино. Никакой базы данных и серверного рантайма: фильмы и сериалы лежат в CSV-файлах, Astro на этапе сборки превращает их в ~19 300 HTML-страниц, а хостится результат как обычный статичный сайт.

| Метрика | Значение |
| :-- | --: |
| 🎬 Фильмов в каталоге | **12 322** |
| 📺 Сериалов в каталоге | **6 975** |
| 🗂 Подборок в `collections.csv` | **67** |
| 🔗 Связей «подборка → тайтл» | **2 745** |
| 📄 HTML-страниц после сборки | **≈ 19 300** |
| ⭐ Средний рейтинг КП, фильмы | **6.58** |
| ⭐ Средний рейтинг КП, сериалы | **7.12** |
| 🖼 Тайтлов без постера | **0** |
| ⚙️ Клиентский JS-фреймворк | **нет** |

**Ключевая идея:** сайт не хранит видеофайлы. Он — SEO-каталог метаданных, который ведёт пользователя на внешние площадки просмотра (SakhTV.Club, Кинопоиск и его зеркала).

---

## Архитектура

```mermaid
flowchart TB
  subgraph CONTENT["📦 Контент — CSV"]
    MV["movies.csv<br/>12 322 записи"]
    SR["serials.csv<br/>6 975 записей"]
    CL["collections.csv<br/>67 подборок"]
  end

  subgraph CORE["⚙️ Слой данных — src/utils/data.ts"]
    PC["parseCsv()<br/>парсер с поддержкой кавычек и переносов"]
    LD["loadMovies() / loadSerials()<br/>маппинг в типизированные объекты"]
    EX["extractSlug() / extractYear()<br/>slug и год выводятся из url"]
  end

  subgraph ASTRO["🚀 Astro — статическая генерация"]
    GP["getStaticPaths()<br/>страница на каждый slug"]
    PG["Шаблоны .astro<br/>+ Tailwind токены"]
  end

  OUT["📁 dist/<br/>~19 300 HTML + inline CSS"]
  HOST["🌍 Хостинг статики / CDN"]
  CLIENT["🖥 Браузер"]

  MV --> PC
  SR --> PC
  PC --> LD
  LD --> EX
  EX --> GP
  GP --> PG
  PG --> OUT
  OUT --> HOST
  HOST --> CLIENT
  CL -.->|пока не используется| LD
```

### Сборка: от строки CSV до готовой страницы

```mermaid
sequenceDiagram
  autonumber
  participant CSV as CSV-файлы
  participant U as utils/data.ts
  participant A as Astro
  participant D as dist/

  CSV->>U: readFileSync(csv)
  U->>U: parseCsv() — кавычки, переносы строк, запятые внутри полей
  U->>U: валидация (id + название + slug + url)
  U-->>A: Movie[] / Serial[]
  A->>A: getStaticPaths() по каждому slug
  A->>D: HTML + инлайн-стили + сжатый HTML
  Note over D: JSON-LD, OG-теги, canonical — уже внутри страницы
```

**Что важно знать про архитектуру:**

- **SSG, а не SSR.** Файловой роутинг + `getStaticPaths()` → каждый тайтл становится отдельным HTML-файлом. Серверный рантайм не нужен, CDN раздаёт готовое.
- **CSV читаются только при сборке.** Никаких запросов в браузере, нет `fetch`, нет клиентских фреймворков.
- **Контент отделён от логики.** Чтобы добавить фильм, достаточно строки в `movies.csv` — код не меняется.
- **Всё оформление — токены Tailwind**, объявленные в `global.css` через `@theme`.

---

## Стек технологий

| Слой | Технология | Версия | Роль |
| :-- | :-- | :-- | :-- |
| Фреймворк | [Astro](https://astro.build) | `^6.4.8` | SSG, роутинг, сборка |
| Стили | [Tailwind CSS](https://tailwindcss.com) | `^4.3.4` | Утилитарные классы, `@theme`-токены |
| PostCSS-плагин | `@tailwindcss/postcss` | `^4.3.4` | Интеграция Tailwind v4 |
| CSS-минификатор | Lightning CSS | через `vite.build.cssMinify` | Минификация стилей |
| Язык | TypeScript | `strict` (astro/tsconfigs/strict) | Типы данных `Movie`, `Serial` |
| Шрифт | `@fontsource-variable/manrope` | `^5.3.0` | Основная гарнитура (self-hosted) |
| Шрифт | `@fontsource-variable/unbounded` | `^5.3.0` | Установлен, пока не подключён |
| SEO | `@astrojs/sitemap` | `^3.7.4` | `sitemap-index.xml` |
| Рантайм | Node.js | `>= 22.23.4` (engines) | Только сборка |

> 💡 **Ноль клиентских фреймворков.** В `dependencies` нет React/Vue/Svelte — только Astro, Tailwind и локальные шрифты. Это хорошая предпосылка для быстрых Core Web Vitals, но сами метрики стоит измерять на живом сайте.

---

## Структура репозитория

```text
anwaporg.com/
├── 📁 public/                 # статика как есть — копируется в dist/
│   ├── favicon.ico
│   ├── favicon.svg
│   └── robots.txt             # + ссылка на sitemap-index.xml
│
├── 📁 src/
│   ├── 📁 assets/logos/       # логотипы площадок (PNG/JPG)
│   ├── 📁 components/
│   │   ├── ContentCard.astro  # карточка тайтла (постер, рейтинг, hover-платформы)
│   │   ├── Footer.astro       # 4-колоночный футер
│   │   ├── Header.astro       # sticky-навигация + CTA SakhTV.Club
│   │   └── SpecialOffer.astro # промо-баннер
│   │
│   ├── 📁 data/               # ⚡ источник правды
│   │   ├── movies.csv         # 12 322 фильма
│   │   ├── serials.csv        # 6 975 сериалов
│   │   └── collections.csv    # 67 подборок / 2 745 связей
│   │
│   ├── 📁 layouts/
│   │   ├── BaseLayout.astro   # <head>: SEO, OG, Twitter, canonical, JSON-LD-слот
│   │   └── PageLayout.astro   # Base + Header + main + Footer
│   │
│   ├── 📁 pages/              # файловый роутинг
│   │   ├── index.astro        # /
│   │   ├── 404.astro          # noindex
│   │   ├── movies/
│   │   │   ├── index.astro    # /movies
│   │   │   └── [slug].astro   # /movies/[slug]
│   │   └── serials/
│   │       ├── index.astro    # /serials
│   │       └── [slug].astro   # /serials/[slug]
│   │
│   ├── 📁 styles/global.css   # @theme: палитра, шрифт, a11y-стили
│   └── 📁 utils/data.ts       # parseCsv, загрузчики, типы
│
├── .gitignore                 # секреты, ключи, серверные конфиги
├── astro.config.mjs           # site, static, sitemap, prefetch, inline CSS
├── postcss.config.mjs
├── tsconfig.json              # strict
├── package.json
└── AGENTS.md                  # заметки для агентов/разработчиков
```

<details>
<summary><b>Почему структура именно такая</b></summary>

- **`src/data/` вместо CMS.** CSV редактируются в любом редакторе/скрипте, диффы читаемые, истории git достаточно.
- **Два layout-а.** `BaseLayout` держит всё про `<head>` (SEO-обвязка), `PageLayout` — про оболочку страницы. Детальные страницы добавляют свой `json+ld` прямо в слот.
- **Компоненты «плоские».** Нет вложенных директорий — при таком масштабе это удобнее.
</details>

---

## Маршруты и страницы

```mermaid
flowchart LR
  H["/ — Главная"]
  M["/movies — каталог фильмов"]
  S["/serials — каталог сериалов"]
  MD["/movies/[slug]<br/>12 322 страницы"]
  SD["/serials/[slug]<br/>6 975 страниц"]
  E["/404 — noindex"]

  H --> M
  H --> S
  M --> MD
  S --> SD
  H -.->|fallback| E
```

| Маршрут | Файл | Тип | Содержимое |
| :-- | :-- | :-- | :-- |
| `/` | `pages/index.astro` | статика | Hero, промо-блок, топ-12 по рейтингу, 6 фильмов, 6 сериалов, SEO-текст |
| `/movies` | `pages/movies/index.astro` | статика | Сетка всех 12 322 фильмов + счётчик в тексте |
| `/movies/[slug]` | `pages/movies/[slug].astro` | `getStaticPaths` | Постер, рейтинги КП/IMDb, 9 кнопок площадок, описание, JSON-LD `Movie` |
| `/serials` | `pages/serials/index.astro` | статика | Сетка всех 6 975 сериалов |
| `/serials/[slug]` | `pages/serials/[slug].astro` | `getStaticPaths` | Аналог фильма, JSON-LD `TVSeries` |
| `/404` | `pages/404.astro` | статика | `noindex, nofollow`, три кнопки возврата |

**Правила образования slug:**

```text
/movie/interstellar-2014/  →  slug: interstellar-2014   year: 2014
/show/house/               →  slug: house               year: (пусто)
/movie/no_hard_feelings-2023/ → slug: no_hard_feelings-2023
```

- Берётся последний сегмент URL, если это не служебное `movie` / `show`.
- Год извлекается регуляркой `\d{4}` из URL — поэтому у сериалов (URL без года) год часто пустой (см. [ограничения](#ограничения-и-техдолг)).
- `trailingSlash: 'never'` — канонические адреса идут **без** завершающего слэша.

---

## Данные: CSV → HTML

### Схема данных

```mermaid
erDiagram
  MOVIE {
    string id PK
    string slug
    string ru_title
    string origin_title
    string kp_id
    string kp_rating
    string imdb_id
    string imdb_rating
    string tmdb_id
    string poster
    string backdrop
    string overview
    string year
  }
  SERIAL {
    string id PK
    string slug
    string name
    string ename
    string kp_id
    string kp_rating
    string imdb_id
    string imdb_rating
    string tmdb_id
    string poster
    string backdrop
    string about
    string year
  }
  COLLECTION {
    string id PK
    string collection_title
    string content_type
    string content_id FK
  }
  COLLECTION }o--|| MOVIE : "content_type=movie"
  COLLECTION }o--|| SERIAL : "content_type=serial"
```

### Состав CSV

| Файл | Записей (parseCsv) | Физ. строк файла | Прошло фильтр | Ключевые поля |
| :-- | --: | --: | --: | :-- |
| `movies.csv` | **12 322** | 12 386 | 12 322 (100 %) | `id, url, ru_title, origin_title, kp_id, kp_rating, imdb_id, imdb_rating, tmdb_id, poster, backdrop, overview` |
| `serials.csv` | **6 975** | 8 478 | 6 975 (100 %) | `id, url, name, ename, kp_id, kp_rating, imdb_id, imdb_rating, tmdb_id, poster, backdrop, about` |
| `collections.csv` | **2 745** | 2 746 | — | `id, collection_title, content_type, content_id` |

> Записей меньше, чем физических строк: описания с переносами внутри кавычек занимают несколько строк и не считаются отдельными записями. Сейчас фильтр `id + название + slug` не отбросил ни одной записи — все прошли.

### Пример записи после парсинга

```json
{
  "id": "2",
  "url": "/movie/interstellar-2014/",
  "slug": "interstellar-2014",
  "ruTitle": "Интерстеллар",
  "originTitle": "Interstellar",
  "kpId": "258687",
  "kpRating": "8,674",
  "imdbRating": "8,7",
  "year": "2014",
  "type": "movie"
}
```

### Как работает загрузчик

```ts
export function loadMovies(): Movie[] {
  const csvPath = resolve(process.cwd(), 'src/data/movies.csv');
  const content = readFileSync(csvPath, 'utf-8');
  const rows = parseCsv(content);        // RFC-подобный парсер: "", переносы, запятые
  if (rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map((values) => {
    const row: Record<string, string> = {};
    headers.forEach((h, i) => (row[h] = values[i] || ''));
    return { /* поля + year и slug из url */ type: 'movie' };
  }).filter((m) => m.id && m.ruTitle && m.slug);
}
```

**Инвентаризация каталога** (команда, которой проверялись цифры выше):

```bash
node --experimental-strip-types -e '
import { loadMovies, loadSerials } from "./src/utils/data.ts";
const m = loadMovies(), s = loadSerials();
const rate = x => parseFloat(String(x.kpRating).replace(",", ".")) || 0;
const avg = a => { const r = a.map(rate).filter(Boolean); return (r.reduce((t, v) => t + v, 0) / r.length).toFixed(2); };
console.log({
  movies: m.length, serials: s.length,
  moviesRated: m.filter(x => rate(x) > 0).length, moviesAvg: avg(m),
  serialsRated: s.filter(x => rate(x) > 0).length, serialsAvg: avg(s),
  noPoster: m.filter(x => !x.poster).length + s.filter(x => !x.poster).length,
  noYearSerials: s.filter(x => !x.year).length,
});
'
```

---

## Каталог в цифрах

### Объём

```text
Фильмы   ███████████████░░░░░░░░░  12 322  (63.9 %)
Сериалы  █████████░░░░░░░░░░░░░░░   6 975  (36.1 %)
```

### Заполненность рейтингов Кинопоиск

```text
Фильмы   11 726 из 12 322   ███████████████████████░  95.2 %
Сериалы   5 912 из  6 975   ████████████████████░░░░  84.8 %
```

### Доля «высоких» оценок (КП ≥ 7)

```text
Фильмы   3 986 из 12 322   ████████░░░░░░░░░░░░░░░░  32.3 %
Сериалы  3 384 из  6 975   ████████████░░░░░░░░░░░░  48.5 %
```

Сериалы в среднем оценены выше фильмов — 7.12 против 6.58.

### Распределение фильмов по годам (топ-6)

```text
2024  ████████████████████████  1 005
2023  █████████████████████     873
2025  ██████████████████        771
2022  ██████████████            580
2018  █████████████             525
2019  ███████████               477
```

*Ширина полосы — доля от максимума (1 005 фильмов в 2024 году).*

### Качество карточек

| Показатель | Фильмы | Сериалы | Вывод |
| :-- | --: | --: | :-- |
| Постеры | 100 % | 100 % | Все карточки с изображением |
| Описание | 12 215 / 12 322 (99.1 %) | 6 965 / 6 975 (99.9 %) | Почти полное покрытие |
| Год | 100 % | 1.1 % (74 из 6 975) | 🔴 Известная проблема извлечения года |
| Рейтинг КП | 95.2 % | 84.8 % | Хорошее покрытие |

---

## Дизайн-система

**Настроение:** тёмный кинозал, красный акцент, золотые рейтинги. Всё держится на 11 токенах в `src/styles/global.css`.

### Палитра

| Токен | HEX | Превью | Где используется |
| :-- | :-- | :-- | :-- |
| `cinema-950` | `#07070c` | ![](https://placehold.co/80x20/07070c/07070c.png) | Фон `body`, нижние градиенты |
| `cinema-900` | `#0d0d14` | ![](https://placehold.co/80x20/0d0d14/0d0d14.png) | Футер, SEO-блок |
| `cinema-800` | `#16161f` | ![](https://placehold.co/80x20/16161f/16161f.png) | Карточки, панели, кнопки |
| `cinema-700` | `#1f1f2b` | ![](https://placehold.co/80x20/1f1f2b/1f1f2b.png) | Границы, бейджи года |
| `cinema-600` | `#2a2a3a` | ![](https://placehold.co/80x20/2a2a3a/2a2a3a.png) | Границы кнопок, скроллбар |
| `cinema-500` | `#3d3d52` | ![](https://placehold.co/80x20/3d3d52/3d3d52.png) | Границы при hover |
| `accent` | `#e63946` | ![](https://placehold.co/80x20/e63946/e63946.png) | Главный CTA, ссылки, focus-ring |
| `accent-hover` | `#ff4d5a` | ![](https://placehold.co/80x20/ff4d5a/ff4d5a.png) | Состояние hover у CTA |
| `gold` | `#f4a261` | ![](https://placehold.co/80x20/f4a261/f4a261.png) | Рейтинг Кинопоиск |
| `text-primary` | `#f1f1f4` | ![](https://placehold.co/80x20/f1f1f4/f1f1f4.png) | Заголовки, основной текст |
| `text-secondary` | `#a0a0b0` | ![](https://placehold.co/80x20/a0a0b0/a0a0b0.png) | Подписи, служебный текст |

### Типографика

| Параметр | Значение |
| :-- | :-- |
| Основной шрифт | `Manrope Variable` → `ui-sans-serif, system-ui` |
| Резерв | `Unbounded Variable` (установлен, не подключён) |
| Заголовки | `font-extrabold`, трекинг `tracking-tight` |
| Размеры H1 | `text-3xl` → `sm:text-4xl` → `lg:text-6xl` (hero) |
| Сглаживание | `antialiased` + `-moz-osx-font-smoothing` |
| Сетка | `max-w-7xl`, карточки 2 → 6 колонок |

### Движение и интерактив

```mermaid
flowchart LR
  A["Карточка в покое<br/>border cinema-700"] -->|hover| B["border cinema-500<br/>shadow black/40"]
  B --> C["Постер scale 1.05"]
  B --> D["Панель площадок<br/>opacity 0 → 1"]
  E["CTA accent"] -->|hover| F["accent-hover<br/>shadow accent/30"]
```

- Переходы `duration-300`, «дорогие» тени `shadow-lg shadow-black/40`.
- Sticky-хедер с `backdrop-blur-sm` и полупрозрачным фоном `bg-cinema-950/95`.
- Кастомный скроллбар 8 px под палитру `cinema-600 → cinema-500`.
- Hover-панель на карточке: первые 4 площадки всплывают поверх градиента.

### Доступность (a11y)

- **Skip-link** «Перейти к контенту» — появляется по `:focus`.
- **`*:focus-visible`** — контур `2px solid accent` с отступом.
- Семантические `header / main / nav / article / section` + `aria-labelledby` у блоков.
- `lang="ru"`, `color-scheme: dark`.
- Alt-тексты у постеров: «Постер фильма {title}».
- `loading="lazy"` + `decoding="async"` в сетках; `loading="eager"` + `fetchpriority="high"` у постера на детальной странице.

---

## SEO и метаданные

```mermaid
flowchart TB
  B["BaseLayout.astro"] --> C["canonical из Astro.site"]
  B --> O["Open Graph + Twitter Card"]
  B --> T["title / description"]
  B --> L["JSON-LD слот на детальных страницах"]
  L --> M["Movie / TVSeries + AggregateRating"]
  S["@astrojs/sitemap"] --> X["sitemap-index.xml<br/>фильтр /draft/"]
  R["public/robots.txt"] --> X
```

| Элемент | Реализация |
| :-- | :-- |
| Canonical | `new URL(Astro.url.pathname, Astro.site)` — всегда абсолютный |
| `og:type` | `website` / `video.movie` / `video.tv_show` |
| OG-изображение | Постер тайтла на детальной странице, `/og-default.jpg` на остальных |
| Twitter | `summary_large_image` |
| JSON-LD | `Movie` (фильм) и `TVSeries` (сериал), `AggregateRating` при наличии рейтинга |
| Title-шаблон | {Название} ({год}) — смотреть бесплатно на Анвап &#124; AnwapOrg |
| Description | Первые ~150 символов описания + рейтинги КП/IMDb |
| Sitemap | `sitemap-index.xml`, интеграция исключает `/draft/` |
| 404 | `noindex, nofollow` |
| Prefetch | `prefetchAll: true`, стратегия `viewport` |

Пример структурированных данных:

```json
{
  "@context": "https://schema.org",
  "@type": "Movie",
  "name": "Интерстеллар",
  "alternateName": "Interstellar",
  "datePublished": "2014",
  "image": "https://…/poster.webp",
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "8.7",
    "bestRating": "10",
    "ratingCount": "1000"
  }
}
```

> ⚠️ `ratingCount: "1000"` — константа, а не реальное число оценок. См. [техдолг](#ограничения-и-техдолг).

---

## Производительность

Ключевые решения в `astro.config.mjs`:

| Настройка | Значение | Эффект |
| :-- | :-- | :-- |
| `output` | `static` | Чистая статика, без серверного рантайма |
| `compressHTML` | `true` | Меньше байт в ответе |
| `inlineStylesheets` | `always` | Нет блокирующего запроса за CSS |
| `cssMinify` | `lightningcss` | Быстрая и компактная минификация |
| `prefetch.prefetchAll` | `true`, `viewport` | Мгновенные переходы в каталоге |
| Шрифты | `@fontsource` локально | Нет сторонних запросов к Google Fonts |
| Изображения | `lazy` + `decoding="async"` | Ленивая загрузка постеров в сетках |
| JS-фреймворки | отсутствуют | Нет гидрации, нет лишних килобайт |

---

## Быстрый старт

```bash
# 1. Клонирование и установка
git clone <repo-url> && cd anwaporg.com
npm ci                     # или npm install

# 2. Разработка
npm run dev                # http://localhost:4321

# 3. Сборка и локальная проверка
npm run build              # → ./dist/
npm run preview            # предпросмотр продакшн-сборки

# 4. Проверка типов
npm run astro -- check
```

| Команда | Действие |
| :-- | :-- |
| `npm run dev` | Dev-сервер на `localhost:4321` |
| `npm run build` | Прод-сборка в `./dist/` |
| `npm run preview` | Локальный предпросмотр сборки |
| `npm run astro ...` | CLI Astro (`check`, `add`, `--help`) |

> 🧭 **По конвенции репозитория (AGENTS.md)** dev-сервер запускается в фоновом режиме, а дальше управляется командами `astro dev stop`, `astro dev status`, `astro dev logs`.

**Требования:** Node.js ≥ 22.23.4 (по `engines`). На машине с версией ниже `npm` может выдавать предупреждение — сборка при этом обычно работает, но каноничной считается указанная версия.

---

## Добавление контента

### Новый фильм

1. Открой `src/data/movies.csv` и добавь строку в порядке заголовков:

```csv
id,url,ru_title,origin_title,kp_id,kp_rating,imdb_id,imdb_rating,tmdb_id,poster,backdrop,overview
99999,/movie/new-movie-2026/,Новый фильм,New Movie,1234567,"7,8",tt1234567,"7,5",987654,https://…/poster.webp,https://…/backdrop.webp,"Описание с запятыми — обязательно в кавычках"
```

2. Правила:
   - `url` должен содержать уникальный slug и (для фильмов) год — `…-2026/`.
   - Поля с запятыми, кавычками или переносами строк — **в двойных кавычках**; внутренние кавычки удваиваются `""`.
   - `id` и `slug` обязаны быть уникальными (иначе `getStaticPaths` создаст конфликтующие маршруты).
   - Постер — прямой HTTPS-URL изображения 2:3 (вёрстка рассчитана на 396×594).
3. Запусти `npm run dev` — новый тайтл появится в каталоге и получит свою страницу.

### Новый сериал

Аналогично, но поля `name` / `ename` / `about` вместо `ru_title` / `origin_title` / `overview`.

### Новая подборка

`src/data/collections.csv` — связь «название подборки → id тайтла»:

```csv
id,collection_title,content_type,content_id
2747,"Фильмы про вампиров",movie,980
```

> Подборки пока не выводятся в интерфейсе — таблица подготовлена под будущую функциональность.

---

## Деплой

```mermaid
flowchart LR
  A["git push"] --> B["CI / локально<br/>npm ci"]
  B --> C["npm run build"]
  C --> D{Проверка dist}
  D -->|ok| E["Загрузка статики<br/>на хостинг / CDN"]
  D -->|ошибка| F["Читаем лог<br/>правим контент"]
  E --> G["Smoke-check<br/>/ + /movies + /sitemap-index.xml"]
```

**Что деплоится:** только содержимое `dist/` — HTML, инлайн-стили, `public/`-ассеты, `sitemap-index.xml`.

**Куда:** любой статический хостинг или CDN (nginx, Cloudflare Pages, Netlify, S3+CDN…). Конфиг конкретного хостинга в репозитории не хранится.

**Чек-лист перед выкладкой:**

- [ ] `npm run astro -- check` без ошибок
- [ ] `npm run build` завершился, количество HTML совпадает с ожидаемым
- [ ] Открывается `/`, `/movies`, `/serials`, любая детальная страница
- [ ] `sitemap-index.xml` доступен, в `robots.txt` он указан
- [ ] 404 возвращает `noindex`
- [ ] OG-картинка и фавиконки отвечают 200

---

## Безопасность

Репозиторий — публичный сайт, но секреты и инфраструктура в него не попадают. Это закреплено в `.gitignore`:

```text
.env, .env.*            # переменные окружения (кроме .env.example)
*.pem, *.key, *.crt     # сертификаты и приватные ключи
id_rsa*, id_ed25519*    # SSH-ключи, .ssh/
.vscode/sftp.json       # FTP/SFTP-доступы (IP, логины, пароли)
deploy.json, .ftppass   # деплой-конфиги
secrets/, credentials/  # каталоги с секретами
*.sqlite, *.db, *.dump  # дампы БД
```

Проверено через `git check-ignore` и `git status` в тестовом репозитории: чувствительные файлы игнорируются, а `package.json`, `src/`, `astro.config.mjs`, `.env.example` — отслеживаются.

**Отдельно про контент:** в `serials.csv` встречаются публичные контакты и реквизиты подкаста (почта, карта, ссылки на Patreon/Boosty). Это часть опубликованного контента, а не конфигурация — но при переносе данных стоит помнить, что они видны всем.

**IP-адреса серверов, ключи и пароли в исходниках отсутствуют** — проверено грепом по всему проекту.

---

## Ограничения и техдолг

| ID | Область | Проблема | Влияние | Приоритет |
| :-- | :-- | :-- | :-- | :-- |
| `D1` | Данные | Год у сериалов пустой в 6 901 из 6 975 случаев: `extractYear()` ищет `\d{4}` в URL, а у сериалов года в URL нет | Неверные/пустые годы, слабые title/description | 🔴 P1 |
| `L1` | Ссылки | В `ContentCard` площадки захардкожены: `https://sakhtv.club/show/dexter/` и голые домены Кинопоиска | Все карточки ведут на «Декстера» и главные страницы | 🔴 P1 |
| `L2` | Ссылки | Опечатка хоста `https://kinopoiskkK.ru/...` в обеих детальных страницах | Битая кнопка «Kinopoisk K» | 🔴 P1 |
| `P1` | Производительность | `/movies` рендерит все 12 322 карточки в одном HTML, `/serials` — 6 975 | Тяжёлый DOM, медленный парсинг и скролл | 🟠 P2 |
| `S1` | SEO | `ratingCount: "1000"` — выдуманная константа в JSON-LD | Риск для rich results | 🟠 P2 |
| `A1` | Ассеты | `/og-default.jpg` и `/apple-touch-icon.png` указаны в `<head>`, но отсутствуют в `public/` | Пустые превью в соцсетях, 404 на иконке | 🟠 P2 |
| `C1` | Контент | `collections.csv` (67 подборок) не используется в коде | Данные «в столе» | 🟡 P3 |
| `C2` | Код | Массив площадок дублируется в трёх файлах | Рассинхрон при правках | 🟡 P3 |
| `F1` | Стили | `@fontsource-variable/unbounded` установлен, но не импортируется | Лишняя зависимость | 🟡 P3 |
| `T1` | Тесты | Нет ни одного автотеста | Регрессии ловятся только руками | 🟡 P3 |
| `E1` | Окружение | `engines` требует Node ≥ 22.23.4, локально встречается 22.22.2 | Предупреждения `npm` | ⚪ P4 |

---

## Дорожная карта

- [ ] **P1** — извлекать год сериалов из отдельного поля/справочника, а не из URL
- [ ] **P1** — единый реестр площадок: slug-шаблон ссылки в одном месте, `ContentCard` получает корректные URL
- [ ] **P1** — исправить `kinopoiskkK.ru` → корректный домен
- [ ] **P2** — пагинация или виртуализация каталогов на 12 322/6 975 карточек
- [ ] **P2** — настоящий `ratingCount` (или удалить `AggregateRating`, если данных нет)
- [ ] **P2** — добавить `public/og-default.jpg` (1200×630) и `apple-touch-icon.png`
- [ ] **P2** — поиск и фильтры (год, рейтинг) на клиенте без фреймворка
- [ ] **P3** — вывести подборки из `collections.csv` на сайт
- [ ] **P3** — дедуплицировать конфиг площадок
- [ ] **P3** — удалить неиспользуемый Unbounded или внедрить его в заголовки
- [ ] **P3** — минимальные тесты загрузчиков (`parseCsv`, slug, год)
- [ ] **P4** — `prefers-reduced-motion` и аудит контраста текста на `accent`

---

## Соглашения разработки

| Правило | Деталь |
| :-- | :-- |
| Адреса | Без завершающего слэша (`trailingSlash: 'never'`) |
| Контент | Только через `src/data/*.csv`, код не трогаем |
| Стили | Только токены `@theme` из `global.css`, без «магических» hex в разметке |
| Типы | `astro/tsconfigs/strict`, интерфейсы `Movie` / `Serial` |
| Разметка | Семантика + `aria-labelledby` у секций, alt у изображений |
| Импорты | Относительные пути внутри `src/`, типы — `import type` |
| Язык интерфейса | Русский (`lang="ru"`) |

---

## Правовая информация

Сайт **не хранит и не раздаёт видеофайлы**. Каталог содержит метаданные (названия, постеры, описания, рейтинги) и ссылки на внешние площадки. Материалы предоставляются исключительно в ознакомительных целях; права на фильмы и сериалы принадлежат их правообладателям.

---

<div align="center">

**AnwapOrg** · каталог фильмов и сериалов · Astro + Tailwind · статика без рантайма

<sub>README · декабрь 2026 · схемы Mermaid рендерятся на GitHub</sub>

</div>
