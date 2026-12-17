// AUTO-GENERATED ARTICLE BODY — 由 scripts/build_blog.py 自动生成
// article: camera-25d · build: 2026-12-17 17:52:10
export const ARTICLE_BODY = {
  "id": "camera-25d",
  "html": "<p>2.5D 地图最迷人的地方在于：它既是立体的，又保持平面地图般的直觉。摄像机固定在角色南侧上方，朝向北方俯视，剩下的交给数学。</p>\n<h2 id=\"sec-1\">一个舒服的俯角</h2>\n<p>试过很多角度，最后停在接近 3:4 的俯角：既能看到建筑的立面，又能一眼看清环形道路和广场布局。</p>\n<pre><code class=\"language-js\">const offset = new THREE.Vector3(0, 13.6, 24.5);\nconst lookHeight = 3.3;\n</code></pre>\n<p>摄像机始终看向角色前方的地面，而不是角色本身，这样画面重心会略微上移，给下方的交互提示留出空间。</p>\n<h2 id=\"sec-2\">指数阻尼</h2>\n<p>直接 <code>lerp</code> 会带来帧率相关的抖动，指数阻尼则天然与时间步长解耦：</p>\n<pre><code class=\"language-js\">function damp(cur, target, lambda, dt) {\n  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));\n}\n</code></pre>\n<p>位置使用较慢的 <code>lambda</code>，注视点稍快一点，镜头移动时就会有轻微的「拖拽感」。</p>\n<h3 id=\"sec-3\">点击寻路与视觉反馈</h3>\n<p>点击地面时会出现一圈向外扩散的光环，告诉玩家目标在哪里；点击建筑铭牌则会自动走到入口并触发交互。</p>\n<h2 id=\"sec-4\">缩放与视差</h2>\n<p>滚轮只改变镜头距离，不改变俯角，避免玩家迷失方向。鼠标轻微偏移则用来给马克杯里的水制造一点点晃动——幅度必须小到几乎察觉不到。</p>\n<h2 id=\"sec-5\">小结</h2>\n<p>好的 2.5D 镜头应该让人忘记镜头的存在：不抢戏、不眩晕，只是在需要的时候把视线带到正确的地方。</p>",
  "toc": [
    {
      "id": "sec-1",
      "text": "一个舒服的俯角",
      "level": 2
    },
    {
      "id": "sec-2",
      "text": "指数阻尼",
      "level": 2
    },
    {
      "id": "sec-3",
      "text": "点击寻路与视觉反馈",
      "level": 3
    },
    {
      "id": "sec-4",
      "text": "缩放与视差",
      "level": 2
    },
    {
      "id": "sec-5",
      "text": "小结",
      "level": 2
    }
  ]
};
