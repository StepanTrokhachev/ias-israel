# ИАС Мониторинг Израиля — Техническая документация

**Курсовая работа • Крайнов П.А. • КА-2107**

---

## Содержание

1. [Описание проекта](#1-описание-проекта)
2. [Архитектура системы](#2-архитектура-системы)
3. [Структура файлов](#3-структура-файлов)
4. [Требования к среде](#4-требования-к-среде)
5. [Развёртывание Backend (FastAPI)](#5-развёртывание-backend-fastapi)
6. [Развёртывание Frontend (Angular)](#6-развёртывание-frontend-angular)
7. [API-справочник](#7-api-справочник)
8. [CSV-файлы данных](#8-csv-файлы-данных)
9. [Функциональность](#9-функциональность)
10. [Формула индекса стабильности](#10-формула-индекса-стабильности)

---

## 1. Описание проекта

Информационно-аналитическая система (ИАС) мониторинга социально-политической ситуации в Государстве Израиль. Система агрегирует данные из RSS-лент ведущих израильских СМИ и постов социальной сети X (Twitter), вычисляет индекс стабильности и отображает информацию в виде интерактивного дашборда.

### Основные возможности

| Вкладка | Функция |
|---------|---------|
| 📊 Обзор | Индекс стабильности, дашборд, сравнение периодов, тренды тональности |
| 🔍 Анализ СМИ | Фильтрация статей по тональности и ключевым словам |
| 📱 Анализ X | Реальные посты из X с анализом тональности |
| 🗺️ Карта | Интерактивная тепловая карта напряжённости с анимацией |
| ⚙️ Настройки | Управление RSS-источниками и параметрами индекса |
| 📈 Тренды | Исторические данные и прогноз на 2024–2026 |

---

## 2. Архитектура системы

```
┌─────────────────────────────────────────────────────────┐
│                    Браузер пользователя                  │
│  ┌───────────────────────────────────────────────────┐  │
│  │         Angular SPA (порт 4200)                   │  │
│  │  OverviewComponent  │  MediaAnalysisComponent     │  │
│  │  SocialAnalysis     │  TensionMapComponent        │  │
│  │  SettingsComponent  │  TrendsComponent            │  │
│  └─────────────────────┬─────────────────────────────┘  │
└────────────────────────┼────────────────────────────────┘
                         │ HTTP REST (JSON)
┌────────────────────────▼────────────────────────────────┐
│             FastAPI Backend (порт 8000)                  │
│                                                          │
│  /api/articles   /api/social   /api/analytics           │
│  /api/config     /api/map      /api/analytics/trends    │
│                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ RSS Parser   │  │  Sentiment   │  │  Analytics    │  │
│  │ (httpx+lxml) │  │  Service     │  │  Service      │  │
│  └──────────────┘  └──────────────┘  └───────────────┘  │
│                                                          │
│  ┌─────────────���────────────────────────────────────┐   │
│  │                 CSV-файлы (data/)                 │   │
│  │  social_posts.csv  indicators.csv  rss_sources   │   │
│  │  geo_locations.csv  key_topics.csv  trend_data   │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                         │
                    Внешние RSS
              (jpost.com, haaretz.com, ...)
```

---

## 3. Структура файлов

### Backend (`/Users/stepantrohacev/PyCharmMiscProject/israil/`)

```
israil/
├── main.py                    # FastAPI приложение, CORS, маршруты
├── models.py                  # Pydantic-модели данных
├── requirements.txt           # Python-зависимости
├── venv/                      # Виртуальное окружение Python
│
├── routers/
│   ├── articles.py            # GET /api/articles, POST /api/articles/load-rss
│   ├── social.py              # GET /api/social/posts
│   ├── config_router.py       # GET/PUT /api/config, управление источниками
│   ├── analytics.py           # GET /api/analytics/overview, compare, trends
│   └── map_router.py          # GET /api/map/events
│
├── services/
│   ├── data_store.py          # Загрузка/сохранение CSV, in-memory хранилище
│   ├── rss_parser.py          # Парсинг RSS через httpx + ElementTree
│   ├── sentiment.py           # Лексический анализ тональности
│   └── analytics.py           # Расчёт индекса, Gini, тренды
│
└── data/
    ├── social_posts.csv       # 80 постов из X (Twitter)
    ├── indicators.csv         # 7 иерархических индикаторов
    ├── geo_locations.csv      # 8 географических точек на карте
    ├── key_topics.csv         # 6 ключевых тематик
    ├── rss_sources.csv        # 20 RSS-источников (редактируется через UI)
    ├── trend_data.csv         # Исторические данные тренда 2024–2026
    └── forecast_data.csv      # Прогноз май–июль 2026
```

### Frontend (`/Users/stepantrohacev/WebstormProjects/israil/`)

```
israil/
├── src/
│   ├── main.ts                # Точка входа Angular
│   ├── index.html             # Корневой HTML
│   ├── styles.css             # Глобальные стили (совпадают с оригиналом)
│   │
│   ├── environments/
│   │   └── environment.ts     # API URL (http://localhost:8000)
│   │
│   └── app/
│       ├── app.ts             # Корневой компонент, переключение вкладок
│       ├── app.html           # Шапка, вкладки, футер
│       ├── app.config.ts      # provideHttpClient()
│       │
│       ├── models/
│       │   └── models.ts      # TypeScript-интерфейсы
│       │
│       ├── services/
│       │   └── api.service.ts # Все HTTP-запросы к backend
│       │
│       └── components/
│           ├── overview/      # Вкладка «Обзор»
│           ├── media-analysis/ # Вкладка «Анализ СМИ»
│           ├── social-analysis/ # Вкладка «Анализ X»
│           ├── tension-map/   # Вкладка «Карта» (Leaflet + heatmap)
│           ├── settings/      # Вкладка «Настройки»
│           └── trends/        # Вкладка «Тренды»
│
├── angular.json               # Конфигурация Angular CLI
├── package.json               # npm-зависимости
└── DOCS.md                    # Эта документация
```

---

## 4. Требования к среде

| Компонент | Версия |
|-----------|--------|
| Python | 3.9+ |
| Node.js | 18+ |
| Angular CLI | 17+ |
| npm | 9+ |

---

## 5. Развёртывание Backend (FastAPI)

### Шаг 1 — Перейти в директорию проекта

```bash
cd /Users/stepantrohacev/PyCharmMiscProject/israil
```

### Шаг 2 — Активировать виртуальное окружение

```bash
# Активация (macOS/Linux)
source venv/bin/activate

# Если venv ещё не создан:
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Шаг 3 — Запустить сервер

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Шаг 4 — Проверить работу

Откройте в браузере:
- **Swagger UI**: http://localhost:8000/docs
- **Health-check**: http://localhost:8000/

Ожидаемый ответ:
```json
{"message": "ИАС Мониторинг Израиля API", "docs": "/docs"}
```

### Параметры запуска

| Параметр | Описание |
|----------|----------|
| `--reload` | Авто-перезагрузка при изменении кода (только dev) |
| `--host 0.0.0.0` | Доступен с других машин в сети |
| `--port 8000` | Порт (должен совпадать с `environment.ts`) |

---

## 6. Развёртывание Frontend (Angular)

### Шаг 1 — Перейти в директорию проекта

```bash
cd /Users/stepantrohacev/WebstormProjects/israil
```

### Шаг 2 — Установить зависимости (первый раз)

```bash
npm install
```

### Шаг 3 — Запустить dev-сервер

```bash
ng serve
# или
npx ng serve --open
```

Приложение откроется по адресу: **http://localhost:4200**

### Шаг 4 — Продакшн-сборка

```bash
ng build --configuration=production
```

Файлы собираются в папку `dist/israil/browser/` — их можно разместить на любом статическом хостинге (Nginx, Apache, GitHub Pages).

### Смена URL backend

Если backend запущен не на `localhost:8000`, измените файл:

```
src/environments/environment.ts
```

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://ВАШ_СЕРВЕР:8000',  // ← изменить здесь
};
```

---

## 7. API-справочник

Базовый URL: `http://localhost:8000`

### Статьи (RSS)

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/articles` | Получить статьи с фильтрами `?start=&end=&sentiment=&search=` |
| `POST` | `/api/articles/load-rss` | Загрузить и распарсить все RSS-источники |
| `DELETE` | `/api/articles` | О��истить базу статей |

### Посты X (Twitter)

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/social/posts` | Получить посты с фильтрами `?start=&end=&sentiment=&search=` |

### Аналитика

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/analytics/overview` | Индекс стабильности + сводка `?start=&end=` |
| `POST` | `/api/analytics/compare-periods` | Сравнение двух периодов |
| `GET` | `/api/analytics/trends` | Историч��ский тренд и прогноз |
| `GET` | `/api/analytics/export` | Экспорт статей в JSON `?start=&end=` |

### Карта

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/map/events` | Географические события `?start=&end=&up_to=` |
| `GET` | `/api/map/geo-locations` | Список точек на карте |

### Конфигурация

| Метод | Путь | Описание |
|-------|------|----------|
| `GET` | `/api/config` | Конфигурация, индикаторы, источники |
| `PUT` | `/api/config` | Сохранить конфигурацию и индикаторы |
| `GET` | `/api/config/sources` | Список RSS-источников |
| `POST` | `/api/config/sources` | Добавить RSS-источник |
| `DELETE` | `/api/config/sources/{id}` | Удалить источник |

---

## 8. CSV-файлы данных

Все данные хранятся в `data/` и загружаются при запуске.

### `social_posts.csv`
80 реальных постов из X (Twitter) по теме Израиля (январь–май 2026).

Поля: `platform, author, text, date, sentiment, likes, url`

### `indicators.csv`
7 иерархических социально-политических индикаторов.

Поля: `id, name, score, why`

Изменить баллы можно через интерфейс (вкладка «Настройки»).

### `geo_locations.csv`
8 географических точек для карты напряжённости.

Поля: `id, name, lat, lon, base_color, keywords`

Ключевые слова используются для подсчёта упоминаний в статьях.

### `key_topics.csv`
6 ключевых тематик для расчёта индекса Gini.

Поля: `id, name, keywords`

### `rss_sources.csv`
20 RSS-источников (редактируется через UI — изменени�� сохраняются обратно в файл).

Поля: `id, name, rss_url, website_url`

### `trend_data.csv` / `forecast_data.csv`
Исторические данные (окт. 2024 — апр. 2026) и прогноз (май–июль 2026).

Поля: `label, stability`

---

## 9. Функциональность

### Загрузка RSS
Нажмите кнопку **«ЗАГРУЗИТЬ ДАННЫЕ ИЗ RSS И X»** в шапке. Бэкенд последовательно обходит все 20 источников, дедуплицирует статьи (коэффициент Жаккара > 0.82) и добавляет новые в память.

### Анализ тональности
Лексический анализ с расширенным словарём:
- Позитив: `peace`, `ceasefire`, `victory`, `security`, ...
- Негатив: `genocide`, `war`, `terror`, `hamas`, `hezbollah`, ...
- Учитываются отрицания (`not`, `no`, `never`) и усилители (`very`, `extremely`)

Диапазон: от -0.98 (крайне негативно) до +0.98 (крайне позитивно).

### K_акт (Коэффициент актуальности)

| Давность материала | K_акт |
|--------------------|-------|
| ≤ 1 день | 1.00 |
| ≤ 3 дня | 0.88 |
| ≤ 7 дней | 0.70 |
| ≤ 14 дней | 0.45 |
| ≤ 30 дней | 0.25 |
| > 30 дней | 0.12 |

### Индекс Gini
Измеряет поляризацию распределения тематик в СМИ и соцсети X.
- G = 0 → равномерно по всем темам
- G = 1 → все публикации об одной теме

---

## 10. Формула индекса стабильности

```
Индекс = BaseStability − (p1 + p2 + p3 + p4) × S + Δ
```

| Переменная | Формула | Значение по умолчанию |
|------------|---------|----------------------|
| BaseStability | — | 85 |
| S (чувствительность) | `SensBase − min(MinSens, days/1.5)` | от 10 до 22 |
| p1 (тональность ��МИ) | `(1 − avgSentiment) × 0.45` | зависит от данных |
| p2 (актуальность) | `(1 − avgKact) × 0.30` | зависит от данных |
| p3 (индикаторы) | `indicatorScoreBase × 0.025` | 0.183 |
| p4 (соц. расхождение) | `(1−sim)×0.6 + sentDiff×0.4 + Gini_X×0.8` | зависит от данных |
| Δ (смещение) | `cos(dayOfMonth) × varianceAmp` | ±4 |

Итоговый индекс зажат в диапазон **[40, 95]**:
- ≥ 78 → Низкий риск (зелёный)
- 65–77 → Средний риск (оранжевый)
- < 65 → Высокий риск (красный)

---

## Быстрый старт (оба сервиса)

```bash
# Terminal 1 — Backend
cd /Users/stepantrohacev/PyCharmMiscProject/israil
source venv/bin/activate
uvicorn main:app --reload --port 8000

# Terminal 2 — Frontend
cd /Users/stepantrohacev/WebstormProjects/israil
ng serve
```

Открыть: **http://localhost:4200**
