# 龍城傳奇 · LongCheng Legend

> 致敬經典「戰法道」三職業玩法的**開源網頁 MMORPG**。零下載、零客戶端、瀏覽器即開即玩;一個 Docker 容器,任何 VPS 一鍵部署。

[PRD](docs/PRD.md) · [部署指南](docs/DEPLOY.md) · [數值設計](docs/GAME_DESIGN.md) · [GM 指南](docs/GM_GUIDE.md) · [第三方素材聲明](THIRD-PARTY-NOTICES.md)

## 特性

- **三職業**:戰士 / 法師 / 道士,致敬經典成長曲線與技能節奏
- **純淨 1.76 式**:一切靠打,無商城、無 VIP、無付費數值
- **核心循環**:打怪升級 → 爆裝(白/綠/藍/紫/金+極品隨機屬性)→ 換裝變強 → Boss/攻城
- **社交與衝突**:PK 紅名、行會、王城攻城(城主稅收)、世界 Boss、拍賣行、挖礦
- **簡繁雙語**一鍵切換,桌面鍵鼠 + 手機虛擬搖桿,PWA 可安裝
- **GM 工具**:遊戲內指令 + 管理統計頁
- **部署**:單容器 `docker compose up -d`,amd64/arm64,數據掛載持久化

## 快速開始

```bash
git clone https://github.com/<you>/longcheng-legend.git
cd longcheng-legend
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
docker compose up -d --build
# 打開 http://<你的VPS-IP>:3000
```

詳細部署(HTTPS 反代、防火牆、備份)見 [docs/DEPLOY.md](docs/DEPLOY.md)。

## 開發

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

## 授權

- 程式碼:[MIT](LICENSE)
- 美術/音效:CC0 素材(見 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md))

## 免責聲明

本項目為**原創致敬作品**:全部程式碼原創,美術使用 CC0 公共領域素材,不包含、不復刻任何受版權保護的官方遊戲素材、音樂、代碼或商標名稱。與任何官方遊戲或公司無關。
