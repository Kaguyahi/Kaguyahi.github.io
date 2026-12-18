// ============================================================
//  页面内歌单数据
//  · 曲目支持两种音频来源，二选一即可：
//    1) url：自定义音频地址（https://... 直链或解析接口）
//    2) id ：网易云单曲 id，播放时通过网易云外链实时加载
//  · duration 单位为秒，仅用于初始列表展示，播放后以音频真实时长为准
//  · 如需更换歌单：修改下方 cover 与 tracks 列表
// ============================================================
export const PLAYLIST = {
  "cover": "https://p1.music.126.net/GAWrn9pGl2mXSgSddbzxPg==/109951174472062229.jpg",
  "tracks": [
    {
      "id": 509313518,
      "title": "longing -Movie Ver.-",
      "artist": "神田沙也加",
      "duration": 188
    },
    {
      "id": 29027459,
      "title": "Overfly",
      "artist": "春奈るな",
      "duration": 268
    },
    {
      "id": 29027453,
      "title": "crossing field",
      "artist": "LiSA",
      "duration": 251
    },
    {
      "id": 1465488128,
      "title": "天ノ弱",
      "artist": "顾时笙",
      "duration": 275
    },
    {
      "id": 35283384,
      "title": "生者的赞歌",
      "artist": "桜庭統",
      "duration": 206
    },
    {
      "id": 1415819888,
      "title": "悠久のカタルシス ~赤城 ver.~",
      "artist": "中原麻衣",
      "duration": 258
    },
    {
      "title": "Resolution",
      "artist": "戸松遥",
      "duration": 290,
      "url": "https://api.injahow.cn/meting/?type=url&id=1396035400"
    },
    {
      "id": 1350160463,
      "title": "勾指起誓",
      "artist": "泠鸢yousa",
      "duration": 184
    },
    {
      "id": 669135,
      "title": "FRIENDS",
      "artist": "米倉千尋",
      "duration": 255
    },
    {
      "id": 2732266957,
      "title": "Montagem Nada Tropica（PHONK）",
      "artist": "X Chamber",
      "duration": 118
    }
  ]
};
