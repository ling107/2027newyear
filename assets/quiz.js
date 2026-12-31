/* ==========================================================================
   LAST NIGHT 2027 · quiz.js
   跨年人格测试：5 道题 → 4 种跨年人格
   ========================================================================== */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var LN = window.LN || {};
    var U = LN.utils;
    var $ = U.$, $$ = U.$$;
    var sfx = LN.sfx;
    var QUIZ_KEY = "ln_quiz_v1";

    var ICONS = {
      hype: '<svg viewBox="0 0 48 48"><path d="M24 4c1.8 11.8 8.2 18.2 20 20-11.8 1.8-18.2 8.2-20 20-1.8-11.8-8.2-18.2-20-20 11.8-1.8 18.2-8.2 20-20Z" fill="currentColor"/><circle cx="39" cy="10" r="3" fill="currentColor"/><circle cx="9" cy="37" r="2" fill="currentColor"/></svg>',
      director: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 13v12l8 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/></svg>',
      chill: '<svg viewBox="0 0 48 48"><path d="M5 29c5-8 9-8 14 0s9 8 14 0 7-8 10-4" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M8 19c4-6 7-6 11 0s7 6 11 0 6-6 9-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".55"/><circle cx="35" cy="11" r="3.5" fill="currentColor"/></svg>',
      dreamer: '<svg viewBox="0 0 48 48"><path d="M34 6a19 19 0 1 0 8 30A16 16 0 0 1 34 6Z" fill="currentColor"/><path d="M37 12c.7 3.8 2.6 5.7 6.4 6.4-3.8.7-5.7 2.6-6.4 6.4-.7-3.8-2.6-5.7-6.4-6.4 3.8-.7 5.7-2.6 6.4-6.4Z" fill="currentColor"/></svg>'
    };

    var ARCHETYPES = {
      hype: {
        code: "TYPE 01", name: "气氛组长", en: "The Hype Captain", color: "#ff6b4a", color2: "#ffd27a",
        desc: "哪里有你，哪里就是主舞台。你相信节日的意义是人赋予的，所以你负责把今晚的气氛直接拉满。",
        traits: ["人群充电宝", "快乐制造机", "社牛属性"],
        line: "今晚的快乐，由你负责。",
        recipes: [
          { label: "去烟花实验室连放十束，把夜空点燃", href: "fireworks.html" },
          { label: "把音量调到最大，听 Midnight Drive", href: "index.html#radio" }
        ]
      },
      director: {
        code: "TYPE 02", name: "倒数导演", en: "The Countdown Director", color: "#8b6cff", color2: "#37d7f5",
        desc: "卡点精准、流程清晰，零点必须完美。别人看烟花，你已经在心里排练了三遍倒计时。",
        traits: ["卡点狂魔", "仪式感拉满", "细节控"],
        line: "零点必须准时，快乐必须到位。",
        recipes: [
          { label: "领取你的 2027 登机牌，把座位选好", href: "wishes.html" },
          { label: "转一次好运转盘，看看天意", href: "arcade.html#wheel" }
        ]
      },
      chill: {
        code: "TYPE 03", name: "松弛感大师", en: "The Chill Icon", color: "#37d7f5", color2: "#d7ff5f",
        desc: "不挤人潮、不立 flag，舒服最重要。你不是不期待新年，只是更相信慢慢来比较快。",
        traits: ["低耗能选手", "沙发哲学家", "情绪稳定"],
        line: "不赶时间，2027 会自己来。",
        recipes: [
          { label: "播放 Afterglow，窝进沙发", href: "index.html#radio" },
          { label: "去愿望墙看看别人的愿望", href: "wishes.html#wall" }
        ]
      },
      dreamer: {
        code: "TYPE 04", name: "灵感夜猫", en: "The Midnight Dreamer", color: "#ff4fa3", color2: "#8b6cff",
        desc: "越夜越清醒，零点之后才是灵感开场。你总能在一片热闹里，捡到一点只属于你的光。",
        traits: ["夜行生物", "脑内小剧场", "浪漫收藏家"],
        line: "别人倒数时间，你收集光。",
        recipes: [
          { label: "摇一组 2027 关键词，看看玄学怎么说", href: "arcade.html#slot" },
          { label: "把愿望贴上墙，留给 2027", href: "wishes.html#wall" }
        ]
      }
    };

    var QUESTIONS = [
      {
        q: "跨年夜 20:00，你通常在？",
        options: [
          { text: "已经组好局，群名都改成“今晚不睡”。", type: "hype" },
          { text: "打开备忘录，开始规划零点前的每一步。", type: "director" },
          { text: "刚洗完澡，准备窝进沙发。", type: "chill" },
          { text: "突然灵感爆发，开始写点东西。", type: "dreamer" }
        ]
      },
      {
        q: "朋友问你“今晚去哪”，你的回答是？",
        options: [
          { text: "“我做了个表格，三个方案备选。”", type: "director" },
          { text: "“跟着我走就对了！”", type: "hype" },
          { text: "“要不……去个没人去过的地方？”", type: "dreamer" },
          { text: "“人少、有座、能点到热饮的地方。”", type: "chill" }
        ]
      },
      {
        q: "距离零点还有 10 分钟，你在？",
        options: [
          { text: "端着饮料，找个舒服的姿势看大家疯。", type: "chill" },
          { text: "在窗边发呆，脑子里已经在放烟花。", type: "dreamer" },
          { text: "负责把气氛炒到最高点。", type: "hype" },
          { text: "盯着倒计时，提前 30 秒开始录像。", type: "director" }
        ]
      },
      {
        q: "零点烟花升起，你的第一反应是？",
        options: [
          { text: "掏出手机，想记下这一刻的光。", type: "dreamer" },
          { text: "大喊“新年快乐”并抱住身边的人。", type: "hype" },
          { text: "安静地笑一下，觉得此刻真好。", type: "chill" },
          { text: "许愿，而且要在心里精准卡在 00:00。", type: "director" }
        ]
      },
      {
        q: "2027 的第一条消息，你会发给谁？",
        options: [
          { text: "发到群里，炸出一排“新年快乐”。", type: "hype" },
          { text: "发给最重要的人，字斟句酌。", type: "director" },
          { text: "发个表情包，意思是“还活着，勿念”。", type: "chill" },
          { text: "发给自己：新一年的第一句悄悄话。", type: "dreamer" }
        ]
      }
    ];

    var quizShell = $("#quizShell");
    var quizView = $("#quizView");
    var quizResult = $("#quizResult");
    var quizNo = $("#quizNo");
    var quizPct = $("#quizPct");
    var quizBar = $("#quizBar");
    var quizQuestion = $("#quizQuestion");
    var quizOptions = $("#quizOptions");
    var quizBack = $("#quizBack");
    var resCode = $("#resCode"), resIcon = $("#resIcon"), resEn = $("#resEn"), resName = $("#resName"),
        resMatch = $("#resMatch"), resDesc = $("#resDesc"), resTraits = $("#resTraits"),
        resRecipes = $("#resRecipes"), resLine = $("#resLine"), resCopy = $("#resCopy"),
        resRetry = $("#resRetry"), resFoot = $("#resFoot"), resultCard = $("#resultCard");

    var qIndex = 0;
    var answers = [];
    var locked = false;
    var currentResult = null;
    var LETTERS = ["A", "B", "C", "D"];

    function renderQuestion() {
      var q = QUESTIONS[qIndex];
      if (!q) return;
      locked = false;
      if (quizNo) quizNo.textContent = "QUESTION 0" + (qIndex + 1) + " / 0" + QUESTIONS.length;
      var pct = Math.round(((qIndex + 1) / QUESTIONS.length) * 100);
      if (quizPct) quizPct.textContent = pct + "%";
      if (quizBar) quizBar.style.width = pct + "%";
      if (quizQuestion) quizQuestion.textContent = q.q;
      if (quizBack) quizBack.disabled = qIndex === 0;
      if (quizOptions) {
        quizOptions.innerHTML = q.options.map(function (o, i) {
          return '<button class="quiz-opt" type="button" data-type="' + o.type + '" data-index="' + i + '">' +
            '<span class="quiz-opt__key">' + LETTERS[i] + '</span>' +
            '<span class="quiz-opt__text">' + o.text + '</span>' +
            '<span class="quiz-opt__arrow" aria-hidden="true">→</span>' +
            '</button>';
        }).join("");
      }
    }

    function chooseOption(btn) {
      if (locked) return;
      locked = true;
      var type = btn.getAttribute("data-type");
      answers[qIndex] = type;
      btn.classList.add("is-selected");
      $$(".quiz-opt", quizOptions).forEach(function (b) { if (b !== btn) b.classList.add("is-dimmed"); b.disabled = true; });
      if (sfx) sfx.pop();
      setTimeout(function () {
        qIndex++;
        if (qIndex >= QUESTIONS.length) finishQuiz();
        else renderQuestion();
      }, 280);
    }

    function finishQuiz() {
      var scores = { hype: 0, director: 0, chill: 0, dreamer: 0 };
      answers.forEach(function (t) { if (scores[t] !== undefined) scores[t]++; });
      var top = 0;
      Object.keys(scores).forEach(function (k) { if (scores[k] > top) top = scores[k]; });
      var order = ["hype", "director", "chill", "dreamer"];
      var last = answers[answers.length - 1];
      var winner;
      if (last && scores[last] === top) winner = last;
      else {
        winner = order.filter(function (k) { return scores[k] === top; })[0] || "hype";
      }
      var match = Math.round(50 + (top / QUESTIONS.length) * 50);
      var result = { type: winner, score: top, match: match };
      U.storage.set(QUIZ_KEY, result);
      showResult(result, true);
    }

    function showResult(result, celebrate) {
      var a = ARCHETYPES[result.type];
      if (!a) return;
      currentResult = result;
      if (resultCard) {
        resultCard.style.setProperty("--r1", a.color);
        resultCard.style.setProperty("--r2", a.color2);
      }
      if (resCode) resCode.textContent = a.code;
      if (resIcon) resIcon.innerHTML = ICONS[result.type] || ICONS.hype;
      if (resEn) resEn.textContent = a.en;
      if (resName) resName.textContent = a.name;
      if (resMatch) resMatch.textContent = result.match + "%";
      if (resDesc) resDesc.textContent = a.desc;
      if (resTraits) resTraits.innerHTML = a.traits.map(function (t) { return "<span>" + t + "</span>"; }).join("");
      if (resRecipes) {
        resRecipes.innerHTML = a.recipes.map(function (r) {
          return '<a class="recipe-link" href="' + r.href + '"><span>' + r.label + '</span><i aria-hidden="true">↗</i></a>';
        }).join("");
      }
      if (resLine) resLine.textContent = "“" + a.line + "”";
      if (resFoot) resFoot.textContent = "把结果发给今晚一起跨年的人，看看谁是「" + a.name + "」。";
      if (resCopy) resCopy.textContent = "复制我的结果";
      if (quizView) quizView.hidden = true;
      if (quizResult) quizResult.hidden = false;
      if (celebrate) {
        if (quizShell) {
          try { quizShell.scrollIntoView({ behavior: LN.reducedMotion() ? "auto" : "smooth", block: "start" }); } catch (err) { quizShell.scrollIntoView(); }
        }
        setTimeout(function () {
          var rect = resultCard ? resultCard.getBoundingClientRect() : null;
          if (rect) LN.confetti(rect.left + rect.width / 2, rect.top + Math.min(rect.height * 0.35, 240), { count: LN.reducedMotion() ? 16 : 44, spread: 340 });
        }, 200);
        if (sfx) sfx.win();
      }
    }

    function resetQuiz() {
      qIndex = 0;
      answers = [];
      locked = false;
      currentResult = null;
      if (quizResult) quizResult.hidden = true;
      if (quizView) quizView.hidden = false;
      renderQuestion();
      if (quizShell) {
        try { quizShell.scrollIntoView({ behavior: LN.reducedMotion() ? "auto" : "smooth", block: "start" }); } catch (err) { quizShell.scrollIntoView(); }
      }
      if (sfx) sfx.click();
    }

    if (quizOptions) {
      quizOptions.addEventListener("click", function (e) {
        var btn = e.target.closest(".quiz-opt");
        if (btn) chooseOption(btn);
      });
    }
    if (quizBack) {
      quizBack.addEventListener("click", function () {
        if (locked || qIndex === 0) return;
        qIndex--;
        answers.length = qIndex;
        if (sfx) sfx.click();
        renderQuestion();
      });
    }
    if (resRetry) resRetry.addEventListener("click", resetQuiz);
    if (resCopy) {
      resCopy.addEventListener("click", function () {
        if (!currentResult) return;
        var a = ARCHETYPES[currentResult.type];
        var url = window.location.href.split("#")[0];
        var text = "我的 2027 跨年人格是「" + a.name + "」(" + a.en + ")，匹配度 " + currentResult.match + "%。" + a.line + " 你是哪种跨年选手？来 LAST NIGHT 2027 测一测：" + url;
        LN.copyText(text).then(function (ok) {
          if (ok) {
            LN.toast("结果已复制，去发给今晚一起跨年的人", 2600);
            resCopy.textContent = "已复制 ✓";
            setTimeout(function () { if (resCopy) resCopy.textContent = "复制我的结果"; }, 2000);
            if (sfx) sfx.pop();
          } else {
            LN.toast("复制失败，请手动截图分享", 2400);
          }
        });
      });
    }

    // 启动：若测过则直接展示结果
    var saved = U.storage.get(QUIZ_KEY, null);
    if (saved && ARCHETYPES[saved.type]) {
      showResult(saved, false);
    } else {
      renderQuestion();
    }
  });
})();
