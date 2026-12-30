# 💼 香港政府筍工實況通 · GovJobPulse HK

> 公務員事務局官方**每小時更新**政府職位空缺 JSON 嘅實時雷達：頂部總覽、類別／學歷／部門／關鍵字即時篩選、筍工薪金透視（月薪制／時薪制）、7 日內截止急單高亮、截止倒數、部門招聘榜＋薪金區間圖表、G.F. 340 申請指南同本機申請追蹤板。

[![Live](https://img.shields.io/badge/Live-govjobpulse--hk.vercel.app-4f46e5)](https://govjobpulse-hk.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-jackyson123%2Fgovjobpulse--hk-0f172a)](https://github.com/jackyson123/govjobpulse-hk)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-15.5.29-000000)
![React](https://img.shields.io/badge/React-19.2-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![Recharts](https://img.shields.io/badge/Recharts-3.11-6366f1)

- 🌐 **Live**：<https://govjobpulse-hk.vercel.app>
- 💻 **GitHub**：<https://github.com/jackyson123/govjobpulse-hk>
- 📡 **資料**：公務員事務局「政府職位空缺」公開資料（data.gov.hk 格式 JSON，官方每小時更新）
- 🌍 **Function Region**：`hkg1`（香港）— `vercel.json` `regions: ["hkg1"]`＋API route `preferredRegion = "hkg1"`
- 🔄 **快取**：伺服器記憶體 5 分鐘＋`Cache-Control: public, s-maxage=300, stale-while-revalidate=600`；上游超時／出錯會清楚標示 `source: "unavailable"`，**唔會用舊數據扮 live**
- ✅ **測試**：Vitest 71 個單元測試＋Playwright 12 個 E2E（4 場景 × 3 視口：1440×900／980×1400／390×844）

![GovJobPulse HK desktop](docs/govjobpulse-hk-desktop.png)

<p>
  <img src="docs/govjobpulse-hk-mobile.png" width="290" alt="GovJobPulse HK mobile" />
  <img src="docs/govjobpulse-hk-tablet.png" width="520" alt="GovJobPulse HK tablet" />
</p>

---

## 這是甚麼

政府職位空缺數量多、招聘條款散落喺每個職位嘅大段文字入面，而且大多有截止日期——撳慢幾日就冇咗。**香港政府筍工實況通（GovJobPulse HK）** 直接接駁公務員事務局官方繁中＋英文 JSON，將 50+ 個職位空缺變成一個明亮、即時、可以篩嘅儀表板：

- **頂部總覽卡**：實時空缺總數（附公務員／NCSC／其他分類）、**7 日內截止急單數**（撳一下只睇急單）、平均月薪參考（以月薪職位計）、招聘部門數。
- **多維即時篩選**：類別（全部／公務員職位／非公務員合約 NCSC／其他政府職位）、學歷要求（中三或以下／DSE 或中五／副學士或高級文憑／大學學位／專業資格／其他不限）、部門下拉（25 個部門／局，附空缺數）、關鍵字搜尋（中英雙語、多字詞 AND、jobid）、排序（截止日期／薪金高→低／薪金低→高／最新刊登）。
- **✨ 筍工薪金透視**：一個面板切換**月薪制／時薪制**（影響薪金排序同右邊薪金區間分佈圖）、**7 日內截止急單高亮**開關、**只睇 7 日內截止急單**、**只睇我嘅追蹤**、重設篩選。
- **職位卡**：部門、職位、月薪／時薪、截止倒數（`剩 X 日`／`剩 X 小時`／`長期招聘`／`已截止`）、聘用條款類別、學歷標籤、一撳書籤收藏。
- **詳情展開＋G.F. 340 申請指南**：完整入職條件、職責、申請方法（官方原文）＋ **G.F. 340 網上申請系統連結**（`https://www.csb.gov.hk`）、部門網上申請系統連結、**證明文件清單**（按職位實際申請方式自動產生）、聘用條款／福利／注意事項、刊登日期、查詢電話同地址、部門網頁、報章刊登同附件。
- **本機申請追蹤板（`localStorage`）**：一撳書籤加入「打算申請」，可改「已交 G.F. 340」／「等面試」；追蹤板顯示三個狀態數目、每項可改狀態／移除／清除全部；重新載入仍保留；唔會上傳任何資料。
- **圖表（Recharts）**：右側（手機／平板就喺下方）**招聘最多部門 Top 10 橫條圖**＋**薪金區間分佈圖**（跟月薪制／時薪制切換）。
- **繁體中文／English** 切換（品牌中文名永遠保留喺左上角）。
- 手機（390×844）／Honor 手機 Chrome「電腦版網站」（980×1400）／桌面（1440×900）三視口零橫向溢出、零 console error、零 hydration mismatch。

### 功能一覽

| 功能 | 說明 |
| --- | --- |
| 左上角中文品牌 | `header h1` 永遠係 `香港政府筍工實況通`，副標題 `GovJobPulse HK`；任何語言都保留 |
| 官方實時徽章 | header `mode-badge`：`data-mode="live"` 綠色「官方實時」＋脈衝點；下方來源列顯示 `更新 YYYY-MM-DD HH:mm HKT` |
| 頂部總覽卡 | 實時空缺總數／7 日內截止急單（可撳，同步 `urgentOnly`）／平均月薪參考／招聘部門數 |
| 類別篩選 | 全部、公務員職位（`iscs=Y`）、非公務員合約 NCSC（`iscs=N` 且用 G.F. 340）、其他政府職位（部門網上系統，如教育局） |
| 學歷篩選 | 官方 `academic` 欄位對應 6 級；一個職位列出多個可接受學歷（OR 關係）→ 每個級別都 match 到 |
| 部門篩選 | 以官方 `deptnamejve` 做 key，選項附空缺數（部門榜排序） |
| 關鍵字搜尋 | 職位／部門／分部／官方學歷原文（繁中＋英文）＋ jobid；多字詞 AND；即時更新 |
| 排序 | 截止日期（未到期 → 已截止 → 長期招聘，最早截止排先）、薪金高→低／低→高（跟月薪制／時薪制，冇相關薪金排最後）、最新刊登 |
| 筍工薪金透視 | 月薪制／時薪制 segmented、急單高亮 switch、急單開關、追蹤開關、重設 |
| 職位卡 | 類別徽章、急單徽章（`⚠ 急單 · 剩 X 日`）、長期招聘徽章、已截止徽章、書籤、部門＋分部、薪金（`HK$35,780/月` 或 `HK$468/時`）、截止日期＋倒數、學歷標籤、展開掣 |
| 詳情展開 | 入職條件、職責、申請方法＋G.F. 340 申請指南＋證明文件清單、聘用條款／福利／注意事項（`<details>`）、刊登日期、分部、查詢電話（`tel:`）／地址、部門網頁、報章刊登、附件、追蹤狀態掣 |
| 本機追蹤板 | `localStorage` key `govjobpulse-hk:tracker:v1`：`plan`（打算申請）／`submitted`（已交 G.F. 340）／`interview`（等面試）；狀態數目、只睇追蹤、移除、清除全部 |
| 圖表 | Recharts：部門 Top 10 橫條圖（`layout="vertical"`）、薪金區間分佈（月薪 6 個區間／時薪 4 個區間，最後一格用金色）；lazy load（`next/dynamic`）唔阻首屏 |
| 語言 | 繁中（預設）／English；偏好存 `localStorage` key `govjobpulse-hk:lang:v1` |
| 質感 | 跟 `motion-design-skill`（Corporate：150–420ms、`cubic-bezier(0.2,0,0,1)`）：卡片 stagger `riseIn`、hover 微升、追蹤掣 press 縮放、急單卡 `urgentPulse`、`prefers-reduced-motion` 全部停用 |
| 無障礙／防呆 | 固定數字格式（唔用 `toLocaleString`、唔用 `localeCompare('zh-HK')`）、SSR 首屏 `now = null`（倒數顯示 `—`）mount 後先計，零 hydration mismatch；官方文字長 URL `overflow-wrap:anywhere` |

---

## 數據管道（全部真實官方數據，無虛構）

### 來源

| 來源 | URL | 格式 | 內容 |
| --- | --- | --- | --- |
| 公務員事務局 政府職位空缺（繁中） | `https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-tc.json` | JSON，**UTF-8 BOM (`\uFEFF`) + CRLF** | 即時空缺（2026-12-30 09:15 HKT 實測：**53** 個） |
| 公務員事務局 政府職位空缺（英文） | `https://www.csb.gov.hk/datagovhk/gov-vacancies/gov-job-vacancies-en.json` | JSON，**UTF-8 BOM** | 同 `jobid` 一對一配對，做英文標題／部門／內文 |

JSON 結構：`common[0].vacancies[]`（每筆一條空缺）、`common[1].timestamp`（官方更新時間，HKT）、`common[2].language`。

### 解析重點（`src/lib/csb/parse.ts`）

- **`stripBom`**：官方兩個檔案開頭都有 `\uFEFF`，直接 `JSON.parse` 會 throw；`parseCsbJson` 先剔 BOM 再 parse，並檢查基本結構。
- **時間**：官方 `"YYYY-MM-DD HH:mm:ss"` 以香港時間解讀 → epoch ms（`Date.UTC(...) - 8h`），唔受伺服器時區影響。`enddate` 年份 ≥ 2099（如 `2099-12-31 23:59:00`）代表**無特定截止日期／長期招聘** → `openEnded: true, endAt: null`，唔會計入急單或顯示「剩 X 日」。
- **類別分類**：`iscs=Y` → `civil`（公務員職位）；`iscs=N` 且 `isgf340=Y` → `ncsc`（非公務員合約）；其餘（部門網上系統，例如教育局）→ `other`（其他政府職位）。
- **學歷級別**：將官方 `academic` 原文（`小六或以下`、`中四`、`中五`、`香港中學文憑考試成績`、`香港中學會考成績`、`香港高級程度會考成績`、`證書`、`文憑或高級證書`、`副學士或高級文憑`、`已註冊專上學院文憑`、`學士學位`、`榮譽學士學位`、`碩士學位或以上學歷`、`學位文憑或學位證書`、`博士學位`、`專業資格`）對應到 `junior / secondary / subdegree / degree / professional` 5 級；完全對應唔到（例如 `其他: 不適用`）→ `other`。
- **薪金**：`minpaym`（月薪）、`minpayh`（時薪）、`minpayd`（日薪）→ 正數，冇就 `null`；詳細薪酬字眼保留官方 `entrypay` 原文。
- **官方 HTML 清理**：`appterm` 等欄位間中帶 `<a href="...">`／`<br>`／`&amp;` → `cleanOfficialText` 轉成純文字（`文字 (網址)`、換行），唔會 render 官方 HTML。
- **合併**：以 `jobid` 配對 TC＋EN，`id` 排序；英文缺失時 fallback 用繁中，仍然係 `source: "live"`（只係繁中上游失敗先至 `unavailable`）。

### 統計（`src/lib/csb/stats.ts`，全部純函數）

- `total`、`civil`、`ncsc`、`other`、`openEnded`
- `urgent7d`：`endAt > now` 且 `endAt - now ≤ 7 日`（已截止唔算）
- `avgMonthly`／`medianMonthly`（只計有月薪嘅職位）、`monthlyCount`、`hourlyCount`、`deptCount`、`byLevel`、`byDept`（按空缺數排序）、`monthlyBands`（6 區間）、`hourlyBands`（4 區間）

### API：`GET /api/vacancies`

`src/app/api/vacancies/route.ts`（`runtime = "nodejs"`、`dynamic = "force-dynamic"`、`preferredRegion = "hkg1"`、`maxDuration = 30`）

成功（HTTP 200）：

```json
{
  "source": "live",
  "language": "tc+en",
  "updatedAt": "2026-12-30 09:15:00",
  "updatedAtMs": 1798593300000,
  "fetchedAtMs": 1798593904971,
  "count": 53,
  "stats": {
    "total": 53, "civil": 22, "ncsc": 27, "other": 4,
    "urgent7d": 13, "openEnded": 28,
    "avgMonthly": 53912, "medianMonthly": 35780,
    "deptCount": 25, "monthlyCount": 47, "hourlyCount": 6,
    "byLevel": { "junior": 6, "secondary": 17, "subdegree": 9, "degree": 21, "professional": 12, "other": 2 },
    "byDept": [{ "key": "衞生署", "dept": { "tc": "衞生署", "en": "Department of Health" }, "count": 12 }],
    "monthlyBands": [{ "key": "m1", "label": { "tc": "少於 $20,000", "en": "Under $20,000" }, "count": 8, "min": 0, "max": 20000 }],
    "hourlyBands": [{ "key": "h1", "label": { "tc": "少於 $80", "en": "Under $80" }, "count": 1, "min": 0, "max": 80 }]
  },
  "vacancies": [
    {
      "id": 50498,
      "title": { "tc": "二級工人", "en": "Workman II" },
      "dept": { "tc": "司法機構", "en": "Judiciary" },
      "division": { "tc": "行政支援部", "en": "..." },
      "category": "civil",
      "levels": ["junior"],
      "monthly": 15480, "hourly": null, "daily": null,
      "openEnded": false, "endAt": 1798711200000, "endLabel": "2026-12-31 18:00",
      "gf340": true, "onlineForm": false, "onlineFormUrl": "",
      "submitDoc": true, "submitDocLink": "wmii_recruitment@judiciary.hk",
      "entryReq": { "tc": "…", "en": "…" }, "duties": { "tc": "…", "en": "…" },
      "appMethod": { "tc": "…", "en": "…" }, "term": { "tc": "…", "en": "…" }
    }
  ]
}
```

上游超時／錯誤（HTTP 503，`Cache-Control: no-store`）：`{ "source": "unavailable", "count": 0, "vacancies": [], "error": "公務員事務局資料逾時", … }` → 前端顯示紅色提示橫幅＋「再試一次」，唔會顯示空殼扮 live。

> 上表數字係 2026-12-30 09:15 HKT 官方 JSON 嘅實測快照；空缺數量每小時變，API 永遠回傳即時值。

---

## 測試與驗收

### 單元測試（Vitest，`tests/`）

```bash
npm test
```

| 檔案 | 覆蓋 |
| --- | --- |
| `tests/parse.test.ts` | UTF-8 BOM（fixture 真係帶 BOM，原生 `JSON.parse` 會失敗）、`stripBom`、`parseCsbJson`、HKT 日期解析／無效日期、2099 長期招聘、學歷對應、類別分類、`cleanOfficialText`、TC＋EN 合併、缺英文 fallback、live 統計一致性、`unavailable` feed |
| `tests/format.test.ts` | `formatInt`／`formatHKD`（唔用 `toLocaleString`）、HKT 時鐘／日期、截止倒數（open／pending／expired／7 日邊界／剩 X 日／剩 X 小時）、薪金顯示 |
| `tests/filter.test.ts` | 類別／學歷（OR 關係）／部門／關鍵字（繁中、英文、jobid、多字詞 AND）／急單／追蹤篩選；截止日期／薪金（月薪制及時薪制，null 排後）／最新刊登排序；`computeStats`（總數、急單、平均／中位月薪、部門榜、學歷分佈、薪金區間加總） |
| `tests/tracker.test.ts` | 追蹤板 `addTracked`／`setTrackedStatus`／`removeTracked`／`countByStatus`／serialize→parse round-trip／壞資料安全；`buildDocChecklist`（G.F. 340 職位、部門網上系統職位、經驗年數、每項非空） |

實測結果：**4 files · 71 tests passed**。

### E2E（Playwright，`e2e/smoke.spec.ts`，3 個視口）

```bash
npm run build && npm run test:e2e
```

- 專案：`desktop-1440x900`、`tablet-980x1400`（Honor 手機 Chrome「電腦版網站」）、`phone-390x844`
- 4 個場景 × 3 視口 **12 passed**，每個場景都檢查 **0 console error、0 hydration warning、0 pageerror、0 水平溢出**，左上角中文品牌 `香港政府筍工實況通`：
  1. **首頁載入**：`mode-badge` = `live`、更新時間 HKT、四張總覽卡同 `/api/vacancies` 統計一致、顯示 `count / count 個職位`、卡片數 = API 總數、急單集中排頭、2 張 Recharts 圖表、追蹤板空狀態
  2. **多維篩選**：公務員 22 → 公務員＋大學學位 → NCSC＋大學學位 → 重設 → 部門（衞生署 12）→ 搜尋「醫生」→ 薪金高→低（驗證月薪序列非遞增、冇月薪排最後）→ 時薪制（`/時` 序列非遞增）→ 急單高亮開／關 → 只睇急單（13）→ 空狀態＋重設
  3. **詳情＋G.F. 340＋追蹤板**：展開詳情（入職條件／職責／申請方法）、G.F. 340 指南、`href` 含 `csb.gov.hk`、`target=_blank`、證明文件清單 ≥ 4 項；書籤收藏 → 打算申請 1 → 改「已交 G.F. 340」→ 追蹤板改「等面試」→ reload 仍保留（`localStorage`）→ 只睇追蹤 1 張 → 移除 → 空狀態
  4. **English**：文字變英文、`Showing N / N posts`、品牌保留中文、G.F. 340 英文連結（`/english/...`）、切返繁中

### 上線實測（`scripts/shoot-live.mjs`）

```bash
BASE=https://govjobpulse-hk.vercel.app OUT=downloads PREFIX=govjobpulse-hk node scripts/shoot-live.mjs
```

檢查 `/api/vacancies`（200、`source: "live"`、`x-vercel-id` 顯示 `hkg1`、快取 header）、三個視口截圖（`downloads/govjobpulse-hk-{desktop,tablet,mobile}.png`，2x）、桌面操作（篩選／搜尋／排序／時薪制／急單／詳情＋G.F. 340／追蹤板 reload 持久化／English／重新整理），結果寫入 `work/govjob/live-report.json`。

### 上線實測結果（2026-12-30 09:29 HKT）

| 檢查 | 結果 |
| --- | --- |
| `GET https://govjobpulse-hk.vercel.app/api/vacancies` | ✅ **200**、`source: "live"`、`updatedAt: 2026-12-30 09:15:00`、**53** 個空缺（公務員 22／NCSC 27／其他 4）、急單 13、平均月薪 HK$53,912、25 個部門；`x-vercel-id: pdx1::hkg1::…`（function 喺 **hkg1**）、`x-vercel-cache: HIT`、`content-encoding: br`、首測 208 ms |
| 三視口（1440×900／980×1400／390×844） | ✅ 全部 HTTP 200、`mode: live`、中文品牌 `香港政府筍工實況通`（left 108／80／62、top 11）、53 張卡、2 張 Recharts 圖、0 console error／0 hydration／0 pageerror、0 水平溢出（`scrollWidth == clientWidth`） |
| 桌面操作（live） | ✅ 公務員 22 → ＋大學學位 6 → 重設 → 部門「衞生署」12 → 搜尋「醫生」10 → 薪金高→低 `HK$139,825/月` → 時薪制 `HK$768/時` → 急單 13 → 詳情＋G.F. 340 連結 `https://www.csb.gov.hk/tc_chi/recruit/application/330.html`＋6 項證明文件清單 → 收藏／已交 G.F. 340／reload 後仍保留 → 移除 → English `Showing 53 / 53 posts` → 重新整理後 `mode: live` |
| 截圖（2x） | `downloads/govjobpulse-hk-desktop.png`（2880×1800）、`downloads/govjobpulse-hk-mobile.png`（780×1688）、`downloads/govjobpulse-hk-tablet.png`（1960×2800）；另有 `govjobpulse-hk-desktop-detail.png`、`govjobpulse-hk-desktop-tracker.png`、`govjobpulse-hk-desktop-en.png`（已 copy 去 `docs/`） |

![GovJobPulse HK detail](docs/govjobpulse-hk-desktop-detail.png)

<p>
  <img src="docs/govjobpulse-hk-desktop-tracker.png" width="520" alt="GovJobPulse HK tracker" />
</p>

---

## 技術棧與專案結構

- **Next.js 15.5.29**（App Router、Server Component 首屏 SSR + Client dashboard）＋ **React 19.2** ＋ **TypeScript 5.9 strict** ＋ **Tailwind CSS 3.4** ＋ **Recharts 3.11** ＋ **lucide-react**
- 首頁 `/`：`force-dynamic`，Server Component 直接叫 `getVacancyFeed()` 攞即時 feed 傳畀 client component（首屏已經有齊職位，SEO 友好）；「重新整理」掣打 `/api/vacancies`。
- 避免 hydration mismatch：所有格式用固定函數（`formatInt`、`formatHKD`、`formatHktDateTime`）；倒數用 `now: number | null` state（SSR＝`null`，mount 後 `useEffect` 設 `Date.now()` 每 60 秒更新）；圖表 `dynamic(..., { ssr: false })`；追蹤板／語言喺 mount 後先讀 `localStorage`。

```
src/
├─ app/
│  ├─ api/vacancies/route.ts    # GET /api/vacancies（hkg1、force-dynamic）
│  ├─ globals.css               # 背景、卡片、急單脈衝、official-text 換行、reduced-motion
│  ├─ layout.tsx                # metadata（中文 title/description/OG）
│  └─ page.tsx                  # Server Component：getVacancyFeed() → <GovJobPulse />
├─ components/
│  ├─ GovJobPulse.tsx           # 主 dashboard（state、篩選、追蹤、localStorage、refresh）
│  ├─ Header.tsx                # 左上角中文品牌＋官方實時徽章＋語言／重新整理
│  ├─ StatStrip.tsx             # 4 張總覽卡（急單卡可撳）
│  ├─ FilterBar.tsx             # 搜尋／部門／排序／類別 pills／學歷 pills／筍工薪金透視
│  ├─ VacancyCard.tsx           # 職位卡 + 展開詳情 + G.F. 340 指南 + 證明文件清單 + 狀態掣
│  ├─ TrackerPanel.tsx          # 本機申請追蹤板
│  ├─ ChartsPanel.tsx           # Recharts 部門榜 + 薪金區間分佈（lazy load）
│  └─ Footer.tsx                # 資料來源、官方連結、免責聲明
└─ lib/csb/
   ├─ types.ts   parse.ts       # BOM、JSON、日期、學歷、分類、文字清理、buildFeed
   ├─ stats.ts   format.ts      # 統計／薪金區間、固定數字格式、截止倒數
   ├─ filter.ts                 # 篩選＋排序（純函數）
   ├─ checklist.ts              # G.F. 340 指南連結＋證明文件清單
   ├─ tracker.ts                # localStorage 追蹤板資料操作
   ├─ i18n.ts                   # 繁中／English 介面文字同標籤
   └─ feed.ts                   # 伺服器抓取＋5 分鐘快取＋unavailable fallback
tests/        # Vitest 單元測試 + tests/fixtures（官方 JSON 8 筆真實樣本，帶 BOM）
e2e/          # Playwright smoke.spec.ts
scripts/      # shoot-live.mjs（上線實測）、shoot-local.mjs（本機截圖）
docs/         # README 截圖
```

### 本機開發

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # Vitest
npm run build && npm run test:e2e   # Playwright（需要網絡連去 csb.gov.hk）
```

部署：推上 GitHub 後喺 Vercel 匯入（framework Next.js、region `hkg1` 已寫喺 `vercel.json`），零環境變數。

---

## 資料來源與免責聲明

- 資料來自公務員事務局「政府職位空缺」公開資料（`csb.gov.hk/datagovhk/gov-vacancies/`），官方每小時更新；本網站伺服器最多快取 5 分鐘。
- 本網站為**非官方**互動介面，所有招聘條款、薪酬、截止日期同申請手續以公務員事務局及招聘部門官方公佈為準；G.F. 340 申請連結指向 `https://www.csb.gov.hk`。
- 追蹤板同語言偏好只存喺用戶自己嘅瀏覽器（`localStorage`），冇任何帳戶、冇上傳。
- 如上游 JSON 暫時超時或出錯，介面會清楚顯示「暫時未能連線」，唔會以舊資料假充實時。

## License

[MIT](./LICENSE) © 2026 Jacky · 奇神小工具 <https://jackyson.great-site.net/>
