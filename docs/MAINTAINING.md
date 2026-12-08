# 训练日记 · 维护说明

这份说明写给以后来改这个 App 的人或 AI(包括本地模型)。改之前先读「1. 结构」和「5. 改代码的流程」。

---

## 1. 结构一览

这是一个**纯前端网页 App(PWA)**,没有自己的服务器:

| 部分 | 放在哪 | 说明 |
|---|---|---|
| 网页本身 | GitHub 仓库 `kemadaily-hue/training-diary`,用 **GitHub Pages** 发布 | 网址 `https://kemadaily-hue.github.io/training-diary/`。推送到 `main` 分支后 1–2 分钟自动上线 |
| 登录 | **Firebase Authentication**(Google 登录) | 项目 `training-diary-aabb4` |
| 数据 | **Firebase Firestore** | 每个人的数据只有本人能读写,规则在 `firestore.rules` |

没有构建步骤:文件改完直接推送即可。

## 2. 文件地图

```
index.html            页面骨架(很短):引入 css/ 和 js/,以及弹窗的 HTML
fb.js                 Firebase 适配层:登录页、把 Firestore 包装成 App 用的 db 接口、文件下载弹窗、状态栏颜色
sw.js                 离线缓存(Service Worker)。新增文件时要把路径加进 CORE 列表
manifest.webmanifest  添加到主屏幕用的配置(名字、图标、颜色)
firestore.rules       数据库安全规则(改了以后要手动粘到 Firebase 控制台发布,见第 4 节)
css/0-patches.css     后来陆续加的样式(加载在最前,和 app 样式冲突时以 app 样式为准)
css/1~5-app.css       主样式,按原顺序切成几段,顺序不能乱
js/1-core.js          基础:部位分组、新手引导、日期/格式化工具、本地缓存、云端同步、boot() 启动、render() 切换页面
js/2-train.js         「训练」页:首页部位卡片、记录动作的编辑器、计时器、自定义动作
js/3-progress.js      「进步」页:曲线、日历、部位周环比、单个动作详情
js/4-body.js          「体重」页:体重/腰围记录、体重比赛、趋势图(拖动/全屏)、底部数字键盘;以及「历史」页 renderHist
js/5-muscles.js       肌肉图、动作演示动画、动作库 LIB(所有内置动作在这里)
js/6-settings.js      「设置」页:选动作、休息天数、部位合并、导出/导入备份、动作列表历史版本
js/7-chat.js          「一起练」:端到端加密聊天、好友邀请、群聊、一起练计划、长按安排训练日、受伤标记
js/8-app.js           全局点击分发(所有带 data-act 的按钮都在这里处理)、主题皮肤、最后调用 boot()
js/9-keyboard.js      聊天时键盘弹出的处理
docs/MAINTAINING.md   本文件
```

**重要:js 文件按编号顺序加载,共享同一个全局作用域。** `S`(全局状态)、`$`(按 id 取元素)、`esc`(转义 HTML)等都定义在 `1-core.js`。不要用 `import/export`,也不要把函数挪到更后面的文件里再在前面的文件顶层直接调用。

### 怎么找到要改的地方

- **按钮点了没反应 / 想加按钮**:按钮写成 `data-act="xxx"`,到 `js/8-app.js` 搜 `a==="xxx"`。
- **某个页面长什么样**:训练 `renderTrain`、一起练 `renderCheer`、进步 `renderProg`、历史 `renderHist`、体重 `renderBody`、设置 `renderSet`。
- **文案**:直接在 js/ 里搜中文。

## 3. 数据存在哪(Firestore)

`{uid}` 是 Firebase 登录用户 ID。

**每人私有(只有本人能读写):** `data/users/{uid}/...`

| 路径 | 内容 |
|---|---|
| `train/days/{日期}` | 某一天的训练记录(`entries`:动作 id → 各组重量/次数) |
| `catalog` | 动作列表 `{list:[...]}`(删除有记录的动作只会标 `hidden`,不会真删) |
| `catalog_hist/v/{时间戳}` | 动作列表的历史版本(每次修改前自动保存) |
| `rules` / `groups` / `prefs` / `ui` | 休息天数、部位合并、偏好、皮肤 |
| `injury` | 受伤休息中的部位 `{g:{部位:开始日期}}` |
| `plan/g/{id}` | 长按安排的训练日 `{k:部位, d:日期}` |
| `body/log/{日期}` | 体重/腰围 `{date,w,wu,waist,cu,t}` |
| `bodyprefs` | 体重/腰围单位 |
| `invite` | 自己的好友码 |
| `ckey` | 聊天私钥(**千万不要删或覆盖**,否则旧聊天全部解不开) |

**共享数据:**

| 路径 | 谁能看 | 内容 |
|---|---|---|
| `profiles/{uid}` | 登录用户按 ID 读取 | 昵称、头像 |
| `keys/{uid}` | 登录用户按 ID 读取 | 聊天公钥(`old` 里保留换过的旧公钥) |
| `dm/{uid}/m/{id}` | 发送者和收件人 | 加密的聊天消息 |
| `gm/{uid}/g/{gid}` | 群成员 | 群信息和发给每个成员的群钥匙 |
| `invites/{好友码}` | 知道码的人 | 好友码对应的用户 |
| `friends/{uid}/f/{好友uid}` | 本人 | 好友关系 |
| `bodyshare/{uid}` | 加入比赛(`on:true`)后所有登录用户 | 体重比赛数据 `{on,name,pts,waist,cpts}` |

## 4. 改数据库规则

规则文件是仓库里的 `firestore.rules`,**改了不会自动生效**:
Firebase 控制台 → Firestore Database → 规则 → 全选粘贴 → 发布。
App 上出现 `permission-denied`,几乎都是规则没更新。

## 5. 改代码的流程(网页上就能完成)

1. 在 GitHub 打开仓库,找到要改的文件(用第 2 节判断在哪个文件,再用 `Ctrl+F` / 网页搜索函数名)。
2. 点铅笔图标编辑,改完点 **Commit changes**。
3. 等 1–2 分钟,手机上把 App 完全关掉再打开。
4. 如果新增了 css/js 文件:在 `index.html` 里引入,并把路径加到 `sw.js` 的 `CORE` 列表。

### 用本地模型(LM Studio 等)改的建议

- **一次只给它一个函数或一小段**,别把整个文件贴进去。
- 提示词模板:
  > 这是一个纯 JS 网页 App 里的一个函数。全局有 `S`(状态)、`$`(按 id 取元素)、`esc`(转义 HTML)、`todayStr()`(今天 YYYY-MM-DD)。
  > 请只修改这个函数,实现:【你的需求】。保持函数名和参数不变,不要用 import,不要删除已有功能。
  > 【贴函数代码】
- 改完先在电脑浏览器打开网址试一下,再在手机上用。
- 大改动(涉及好几个文件或数据库规则)还是交给更强的 AI。

## 6. 常见问题排查

| 现象 | 原因 / 办法 |
|---|---|
| 红字 `permission-denied` | 数据库规则没发布最新版(第 4 节) |
| 改了代码手机上没变 | 等 1–2 分钟;把 App 从后台划掉再打开 |
| 登录弹窗报错 | Firebase → Authentication → 设置 → 已获授权的网域里要有 `kemadaily-hue.github.io` |
| 页面白屏 | 电脑浏览器打开网址,按 F12 看 Console 红色报错,通常是刚改的代码有语法错误。可以在 GitHub 上把最近一次提交还原(Revert) |
| 数据丢了 | 设置 → 备份 → 导入之前导出的 json;动作列表可在「动作列表历史版本」里恢复 |

## 7. 备份

设置 → 备份 → 「导出完整备份」会生成 `training-diary-backup_日期.json`,包含训练记录、动作列表、设置和体重记录。建议定期导出一份存到网盘。

---

## 附:每个 js 文件里的函数

### js/1-core.js

`normGroups` · `groupsFromAssign` · `assignFromGroups` · `applyGroups` · `groupOfBase` · `isCompound` · `obOpen` · `renderOb` · `obSave` · `isCore` · `isTri` · `baseOf` · `partOf` · `pad` · `fmtD` · `todayStr` · `toDate` · `shift` · `ts` · `gap` · `md` · `ago` · `wText` · `weekStart` · `num` · `nf` · `catalog` · `exById` · `day` · `allDates` · `sessions` · `cardioFields` · `cardioMin` · `segText` · `cardioText` · `cardioBrief` · `unitOf` · `sKey` · `isAssist` · `segs` · `repsOf` · `metric` · `repsStr` · `cells` · `fmtEntry` · `lastBefore` · `isPR` · `setSync` · `writeDay` · `saveDay` · `lsGet` · `lsSet` · `sbOn` · `sbEnter` · `sbExit` · `pendKey` · `savePend` · `saveCache` · `loadCache` · `pendCount` · `flushAll` · `pump` · `repairCatalog` · `histOpen` · `histRestore` · `saveCatalog` · `importPending` · `boot` · `render` · `depth` · `syncHist` · `fitHome`

### js/2-train.js

`renderTrain` · `openEditor` · `prefill` · `fixLevels` · `renderEditor` · `wheelHtml` · `touch` · `cdBtn` · `cdStop` · `cdDone` · `cdToggle` · `tmrFmt` · `tmrBtn` · `tmrStop` · `tmrToggle` · `commitDraft` · `renderCardioEditor` · `closeSheet` · `openAddEx` · `renderAddEx` · `nxSet` · `saveAddEx`

### js/3-progress.js

`niceStep` · `lineChart` · `spark` · `seriesOf` · `sLabel` · `abbr` · `calDone` · `calHtml` · `convW` · `todayCmp` · `foldOpen` · `foldHead` · `renderProg` · `partSeries` · `partWoW` · `pct` · `pcls` · `bindMulti` · `bindChartEl` · `renderPartDetail` · `multiChart` · `renderDetail` · `histW` · `histCmp`

### js/4-body.js

`bodyUnits` · `bodyKeep` · `renderBody` · `watchShare` · `shareCPts` · `sharePts` · `publishShare` · `saveBodyU` · `renderBsSet` · `bsSet` · `bodyPeople` · `bodyBoard` · `bodyWindow` · `drawBodyChart` · `timeChart` · `bindBodyDrag` · `bfsOpen` · `bfsFit` · `bfsClose` · `renderBfs` · `bkPre` · `bkOpen` · `bkKey` · `renderBk` · `bkSave` · `bodySave` · `bodyDel` · `renderHist`

### js/5-muscles.js

`exMuscles` · `muscFig` · `exMuscles2` · `exMuscHtml` · `adir` · `aadd` · `aik` · `alerp` · `amix` · `aseg` · `aSide` · `aFront` · `aProp` · `aFrame` · `exDemo` · `exDemoHtml` · `demoRun` · `renderMusc` · `muCenter` · `muscLabeled` · `muscHtml` · `rebuildLib` · `libItems`

### js/6-settings.js

`renderSet` · `normName` · `matchPreset` · `maybeMigrate` · `stableStr` · `autoTarget` · `tgtManual` · `partNeed` · `grpXs` · `grpN` · `exportRows` · `toCsv` · `exportJson` · `importJson` · `exportCsv` · `restDays` · `ruleCur` · `rulesChanged` · `ruleText` · `saveRules` · `grpBoxes` · `boxesAssign` · `curAssign` · `grpChanged` · `grpMoveTo` · `mergeHtml` · `endDrag` · `grpSave` · `rulesHtml` · `setCat` · `setDraft` · `draftDiff` · `saveDraft` · `exOn` · `exOff`

### js/7-chat.js

`cheerAgo` · `rid` · `initChat` · `chatPull` · `subGroups` · `aesFor` · `encWith` · `decWith` · `enc` · `aesOldFor` · `decAny` · `healGroups` · `loadGroupKeys` · `keyForMsg` · `allMsgs` · `decryptAll` · `trainSoon` · `watchKey` · `ensureInvite` · `invLink` · `inviteHtml` · `invSay` · `invCopy` · `invShare` · `addFriendByCode` · `invAdd` · `acceptInvite` · `tlToast` · `chatChanged` · `legacyPartner` · `runMigrate` · `parseGName` · `grpRenamed` · `gRenOpen` · `gRenSave` · `convName` · `thread` · `convs` · `seenOf` · `unreadOf` · `markSeen` · `updDot` · `needNames` · `dayLbl` · `avHtml` · `renderCheer` · `box_scroll` · `chatDoc` · `cheerSend` · `todayKinds` · `parsePlan` · `plainOf` · `bubHtml` · `syncPlans` · `syncPlansNow` · `threadMsgsAll` · `renderPin` · `stripsHtml` · `todayLabel` · `isTodayPlan` · `togetherSet` · `planOpen` · `renderPl` · `planSend` · `openNp` · `renderNp` · `npGo` · `openLp` · `renderLp` · `planGet` · `planAll` · `planId` · `setPlan` · `injGet` · `setInj`

### js/8-app.js

`ntOpen` · `ntSave` · `applySkin` · `setSkin` · `powerUp` · `bearEgg` · `psyBurst` · `psyEgg` · `celebrate` · `applyTheme`

### js/9-keyboard.js



