# GM 指南

## 建立 GM 帳號

```bash
# 先到網頁註冊帳號,再執行:
docker exec longcheng-legend node scripts/create-gm.mjs <帳號名>
# 取消 GM:
docker exec longcheng-legend node scripts/create-gm.mjs <帳號名> off
# 列出所有帳號:
docker exec longcheng-legend node scripts/create-gm.mjs
```

> 授權後需重新登入/進入遊戲才生效。

## 遊戲內指令

在聊天框輸入(以 `/gm ` 開頭):

| 指令 | 說明 |
|---|---|
| `/gm help` | 指令列表 |
| `/gm announce <文字>` | 全服公告 |
| `/gm gold <n>` | 給自己金幣 |
| `/gm give <物品ID> [n]` | 給自己物品(見下方物品ID) |
| `/gm level <1-60>` | 設置自己等級 |
| `/gm spawn <怪物ID> [n]` | 在身邊刷怪 |
| `/gm goto <玩家名>` | 傳送到該玩家 |
| `/gm tele [地圖ID] <x> <y>` | 傳送 |
| `/gm mute <玩家名> [分鐘]` | 禁言 |
| `/gm unmute <玩家名>` | 解除禁言 |
| `/gm kick <玩家名>` | 踢下線 |
| `/gm online` | 在線名單 |
| `/gm boss` | 立即刷新世界BOSS |
| `/gm siege` | 立即開始攻城戰(測試用) |
| `/gm monsters` | 怪物總數 |

## 地圖 ID

`longcheng` 龍城 · `cangye` 蒼野草原 · `orc_cave` 獸人洞窟 · `temple` 古神廟 · `tomb` 石墓深淵 · `dragon_realm` 魔龍祕境 · `kingdom` 王城 · `mine` 礦洞

## 常用物品 ID(傳說品質)

- 武器:`w_flame_dragon` `w_dragoncity` `w_overlord`(戰)、`w_frost_staff` `w_chaos_staff` `w_starfall`(法)、`w_holy_fan` `w_universe_fan` `w_rebirth_fan`(道)
- 防具:`a_king_armor` `a_heaven_armor` `h_king_helm` `n_star_pendant` `r_dragon_ring` `m_glory_medal`
- 藥水:`p_hp_l` `p_mp_l` `p_hpmp`
- 技能書:`book_warrior_*` `book_wizard_*` `book_taoist_*`(完整清單見 `public/i18n/zh-CN.json` 的 item.book_* 條目)
- 行會/攻城令牌:`guild_token` `siege_token`
- 經驗丹:`exp_elixir` · 鋤頭:`pickaxe` · 回城卷:`town_scroll`

## 管理統計頁

GM 帳號的 token 可訪問 `GET /api/admin/stats`(在線數、註冊數、登入數、怪物擊殺、死亡數、簽到數等)。遊戲內排行榜面板 V2 提供圖形化後台。

## 活動說明

- **世界BOSS**:每日 21:00 自動刷新於魔龍祕境,按傷害排名發金幣獎勵。
- **雙倍經驗**:每日 19:00-21:00。
- **王城攻城**:每週六 20:00-21:00,行會會長持「攻城令牌」找攻城 NPC 申請。
- **每日簽到**:連續 7 天遞增獎勵,斷簽重置。
