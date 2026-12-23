# 資料來源、原創素材及使用限制

## 地理資料

原始高程及地名資料源自香港特別行政區政府地政總署，經「資料一線通」DATA.GOV.HK 及空間數據共享平台提供。相關知識產權屬香港特別行政區政府及有關機構。DD365 為獨立教學衍生作品。分發原始資料、衍生地圖、工作紙、數據或複製本時，請保留出處和權屬說明，並參閱 [資料一線通使用條款](https://data.gov.hk/tc/terms-and-conditions)。

### 高程格網

- [地政總署 5 米方格網 DTM 主要特徵](https://www.landsd.gov.hk/tc/spatial-data/open-data/kf_dtm.html) 及 [原始 ZIP](https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip)。資料源自 2014 年 1、2 月及 2015 年 1 月航攝，經 2015 年 12 月版 DOP5000 衍生。2017 年出版，2019 年 3 月更新。
- 格網使用香港 1980 方格網坐標，單位為米，高程以香港主水平基準表示。原始 ArcInfo ASCII 有 12,751 欄及 9,601 行，左上格中心為東距 800000、北距 848000。原始產品在 90% 置信水平列出 ±5 米，這項規格不可直接套用於下列抽樣、內插或通視結果。
- 由左上格開始每隔三行、三欄保留一點，得 4,251 × 3,201，即 13,607,451 個 15 米間距的取樣點。每點保存整數高程，先做相鄰差值編碼，再用 DEFLATE 壓縮。`art/terrain.deflate` 內置於應用。相鄰點間以雙線性內插求高。圖中藍色是零高程示意，不代表實測海岸線或水深。圖框超出測量覆蓋的地方，零值亦可能是缺乏地形資料。
- 剖面以 A 作起點，在每個穿過的格內，分別檢查高程及地面減視線的二次函數極值。座標沿剖面線以等距取樣顯示。讀取坡度時使用前後最多各 15 米的高差，接近端點就縮短範圍。向 B 上升為正。CSV 只列出繪圖樣點，連續內插所得的最先遮擋位置未必剛好是某一行。
- 視線只計兩端地面加觀察高度後的直線。模型可能包含當年道路或地面物件。未計地球曲率、折射、實際能見度、樹木、現時樓宇及其後工程。短距離、海邊、細小谷脊或僅差幾米的結論尤其容易受影響。只供課堂讀圖，切勿用作行山、測量、現場通視或安全判斷。

### 地名

[地政總署地名資料庫](https://data.gov.hk/en-data/dataset/hk-landsd-openmap-landsd-geographic-name/resource/80fb7aa4-a7b9-4e10-8292-87ca1a224198) 經 [空間數據共享平台 WFS](https://portal.csdi.gov.hk/server/services/common/landsd_rcd_1648571595120_89752/MapServer/WFSServer?service=WFS&version=2.0.0&request=GetCapabilities) 取得。用 `GEO_NAME_ID` 連接點位及名稱，優先顯示官方繁體中文或英文名稱，保留別名供搜尋。位置取至整米。此版本有 2,706 個點位，當中 315 個分類為山峰，另有 120 條別名記錄。位置是名稱索引，不保證等同山頂、建築入口或指定觀測點。八組課堂範圍及 A、B 線為 DD365 選取的練習。

### 更新離線地理資料

隨附兩個壓縮檔已足夠重建應用，無須每次下載。以下是更新方法，在原始碼根目錄執行，會取代 `art/` 內的兩個地理檔。上游資料日後可能改版，請先保留原檔、核對來源及抽查座標。

```sh
mkdir -p .work/lands
curl -fL 'https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip' -o .work/lands/terrain.zip
unzip -p .work/lands/terrain.zip '*.asc' | node tools/prepare-terrain.mjs

base='https://portal.csdi.gov.hk/server/services/common/landsd_rcd_1648571595120_89752/MapServer/WFSServer'
for layer in GEO_PLACE_NAME PLACE_NAME
do
  curl -fL "$base?service=WFS&version=2.0.0&request=GetFeature&typeNames=csdi:$layer&srsName=EPSG:2326&outputFormat=GEOJSON&count=10000" -o ".work/lands/$layer.json"
done
node tools/prepare-places.mjs .work/lands
npm run build
npm test
```

本版於 2026 年 12 月 19 日取用，以下為檔案 SHA-256。上游更新、序列順序或壓縮器版本變化都可能令檔案雜湊改變。

| 檔案 | SHA-256 |
| --- | --- |
| terrain.zip | `785718f462ae6de3c9e1fed2bf9fe5affe1c1d739c0a969fd62cf3680b4b33ab` |
| GEO_PLACE_NAME.json | `64efc88639fd4371aaa76a316e06926fd18be399fb4b9df7b4e84f50cf1e9108` |
| PLACE_NAME.json | `a7de9196f8fd6c1f9ea0ff499a478db453db90d11a264b89e66704f32ce7371d` |
| terrain.deflate | `6c48b2249df221c273e87f037c78f8098d4d66696085d0e52f94119211bf1345` |
| places.deflate | `324282fc040439ad36847c13e9e22007cbf03e4462b5ea295a4b1e59c7109253` |

## 其他四款

- **三面砌圖** 的題型、題碼、視圖、積木及規則由本專案製作。練習採用每格由地面向上堆疊、不可懸空的模型。課堂背景可參閱 [教育局《不同角度看立體》](https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/ma/curr/Ex6.pdf)。
- **手繪紙偶片場** 的金魚、機械人、轉軸、舞台布幕及演出時間線由程式繪製及控制。香港舞台背景、失物站道具及參考相為本專案以圖像生成工具製作的虛構靜態素材，可隨本程式使用及改作。原始碼包 `art/README.md` 附實際提示詞。匯入圖畫、錄音及其他作品仍由原權利人保留權利。
- **尋回水樽** 的編號、箱格及核對特徵均為示例。搜尋用色相及明暗分佈、九個空間分區和橫直輪廓，不承諾辨識率。請人手查核及處理相片。職員檔使用瀏覽器 [Web Crypto 金鑰衍生](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey) 及 [AES-GCM](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams)，每櫃以隨機 16 位元組鹽值配合 PBKDF2 SHA-256 600,000 次，另存時產生新 12 位元組 IV。參數背景見 [OWASP 密碼儲存指引](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。加密保護下載檔，已解鎖畫面、已下載副本同裝置管理仍須另行照顧。
- **數理插圖工作室** 的例題、數值、向量繪圖及排版由程式自行產生。光學只描述理想平面界面，角度由法線量度，示意圖只繪題目所求光路。參閱 [The Physics Classroom 折射定律](https://www.physicsclassroom.com/Teacher-Toolkits/Snells-Law/Snells-Law-Complete-ToolKit)。

## 開源聲明

DD365 程式碼按 MIT 發佈。地政總署資料及其衍生圖層保留上述來源、權屬及使用條款。Lucide 圖示同 fflate 壓縮程式各自保留原授權。授權文本見 `NOTICES.txt`，亦已嵌入每個 HTML。
