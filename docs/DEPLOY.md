# 部署指南 (VPS)

一個 Docker 容器,任何 Linux VPS 都能跑。支援 amd64 / arm64。

## 最快速部署(手動 build)

```bash
# 1. 取得代碼
git clone https://github.com/<你的帳號>/longcheng-legend.git
cd longcheng-legend

# 2. 設定密鑰(必改!)
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env

# 3. 啟動
docker compose up -d --build

# 4. 打開 http://<VPS-IP>:3000
```

## 用 GitHub Actions 鏡像部署(推薦)

推送到 GitHub 後,`.github/workflows/docker-publish.yml` 會自動構建並發佈到 **GHCR**:

```bash
# 在 VPS 上:
git clone https://github.com/<你的帳號>/longcheng-legend.git
cd longcheng-legend
# 修改 docker-compose.yml 的 image 為:
#   image: ghcr.io/<你的帳號>/longcheng-legend:latest
echo "JWT_SECRET=$(openssl rand -hex 32)" > .env
docker compose pull
docker compose up -d
```

> 私有倉庫需要先建立 GitHub Personal Access Token(Package:read)並 `docker login ghcr.io -u <帳號> -p <token>`。

## HTTPS 反向代理(Caddy,最簡單)

```bash
sudo apt install -y caddy
# /etc/caddy/Caddyfile
#   mir.example.com {
#       reverse_proxy localhost:3000
#   }
sudo systemctl reload caddy
```

Nginx 亦可:

```nginx
server {
    listen 443 ssl;
    server_name mir.example.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

WebSocket 升級頭**必須**如上配置,否則遊戲連不上。

## 防火牆

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
# 不要把 3000 直接開給公網,遊戲走 80/443 反代
```

## 數據備份與還原

```bash
# 手動備份
docker exec longcheng-legend sh -c 'cp /data/game.db /data/game.db.bak'

# 每日自動備份(cron)
# crontab -e 加入:
#   0 4 * * * docker exec longcheng-legend sh -c 'cp /data/game.db /data/backup-$(date +\%Y\%m\%d).db'

# 還原:停止容器後
docker compose stop
# 把備份檔放回 volume:
#   docker run --rm -v longcheng-legend_game-data:/data -v $PWD:/backup alpine cp /backup/game.db /data/game.db
docker compose start
```

## 建立 GM 帳號

```bash
# 先在網頁註冊一個帳號,然後:
docker exec longcheng-legend node scripts/create-gm.mjs <帳號名>
```

## 常用運維

```bash
docker compose logs -f game          # 看日誌
docker compose restart               # 重啟
docker compose down                  # 停止(數據在 volume,不丟)
docker compose pull && docker compose up -d   # 升級
```

## 環境變數

| 變數 | 預設 | 說明 |
|---|---|---|
| `PORT` | 3000 | 容器內端口 |
| `JWT_SECRET` | - | **必改**,長隨機字串 |
| `DATA_DIR` | /data | 數據目錄 |
| `SITE_URL` | http://localhost:3000 | 對外網址(公告用) |
| `FEATURE_SIEGE` | 1 | 攻城開關 |
| `FEATURE_AUCTION` | 1 | 拍賣行開關 |
| `FEATURE_MINING` | 1 | 挖礦開關 |
| `FEATURE_EVENTS` | 1 | 每日活動開關 |

## 性能參考

- 2C4G VPS:約 300 人同時在線無壓力(20Hz tick、視野裁剪、SQLite WAL)。
- 超過 500 人:見 docs/PRD.md §7 的擴展路徑(多實例 + Redis 分圖)。

## 疑難排查

| 症狀 | 處理 |
|---|---|
| 頁面打不開 | `docker compose ps` 看容器狀態;`curl localhost:3000/api/health` |
| 進遊戲轉圈 | 檢查反代是否配置了 WebSocket Upgrade 頭 |
| 帳號登不上 | JWT_SECRET 改了會讓舊登入失效,重新登入即可 |
| 數據丟了 | 確認 volume `game-data` 掛載存在,不要 `docker compose down -v` |
