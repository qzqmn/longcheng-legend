# 龍城傳奇 · LongCheng Legend

> 致敬經典「戰法道」三職業玩法的**開源網頁 MMORPG**。零下載、零客戶端、瀏覽器即開即玩;一個 Docker 容器,任何 VPS 一鍵部署。

[PRD](docs/PRD.md) · [部署指南](docs/DEPLOY.md) · [數值設計](docs/GAME_DESIGN.md) · [GM 指南](docs/GM_GUIDE.md) · [素材檢視](/atlas.html) · [第三方素材聲明](THIRD-PARTY-NOTICES.md)

![龍城畫面](docs/preview-town.jpg)

## 特性

- **三職業**:戰士 / 法師 / 道士,致敬經典成長曲線與技能節奏(7 級學首技、35 級學大招)
- **純淨 1.76 式**:一切靠打,無商城、無 VIP、無付費數值
- **核心循環**:打怪升級 → 爆裝(白/綠/藍/紫/金 + 極品隨機屬性)→ 換裝變強 → Boss/攻城
- **社交與衝突**:PK 紅名、行會、王城攻城(城主稅收)、世界 Boss、拍賣行、挖礦、每日簽到、雙倍經驗
- **8 張程序化地圖**:龍城、蒼野草原、獸人洞窟、古神廟、石墓深淵、魔龍祕境、王城、礦洞
- **簡繁雙語**一鍵切換,桌面鍵鼠 + 手機虛擬搖桿,PWA 可安裝
- **GM 工具**:遊戲內指令 + 管理統計頁
- **部署**:單容器 `docker compose up -d`,amd64/arm64,數據掛載持久化,GitHub Actions 自動發布 GHCR 鏡像

## 快速開始

最快:直接拉取已發布的公開鏡像(amd64 / arm64):

```bash
docker run -d --name longcheng-legend --restart unless-stopped \
  -p 3000:3000 \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e SITE_URL="http://<你的VPS-IP>:3000" \
  -e DATA_DIR=/data \
  -v longcheng-data:/data \
  ghcr.io/qzqmn/longcheng-legend:latest
# 打開 http://<你的VPS-IP>:3000
```

從原始碼建置:

```bash
git clone https://github.com/qzqmn/longcheng-legend.git
cd longcheng-legend
cp .env.example .env   # 編輯 .env,改 JWT_SECRET
docker compose up -d --build
```

詳細部署(HTTPS 反代、防火牆、備份)見 [docs/DEPLOY.md](docs/DEPLOY.md)。

## 開發

```bash
npm install
npm run build
npm start          # http://localhost:3000
node scripts/smoke.mjs   # 端到端測試(需先 build)
```

## 玩法速查

| 操作 | 鍵位 |
|---|---|
| 移動 | WASD / 方向鍵 / 點擊地面自動尋路 |
| 攻擊/拾取 | 滑鼠左鍵點怪 / F / 空白 |
| 世界地圖 | 點右上小地圖或按 M |
| 背包 | B(裝備=點物品後「穿戴」) |
| 屬性 | C |
| 技能 | K,快捷鍵 1-8 |
| 行會/拍賣 | G / Y |
| 縮放 | 滾輪 |
| 聊天 | 底部輸入框,`/gm` 開頭為 GM 指令 |

## 授權

- 程式碼:[MIT](LICENSE)
- 美術:角色、怪物、城鎮由程式即時繪製(原創);部分通用素材為 CC0(Kenney,見 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md))
- 音效:CC0 / 程序化合成

## 免責聲明

本項目為**原創致敬作品**:全部程式碼與程序化美術原創,通用素材來自 CC0 公共領域,不包含、不復刻任何受版權保護的官方遊戲素材、音樂、程式碼或商標名稱。與任何官方遊戲、公司無關。
