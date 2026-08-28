#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建 pet/words.json：从 KyleBing/dict 的 book-json-sentence 取 CET4/CET6 全量词表，
归一化 + 去重，并附加手写 grammar / slang 数组。
用法：python build_words.py
"""
import json, os, sys, tempfile, subprocess, shutil, io

REPO = "https://github.com/KyleBing/dict"
# raw.githubusercontent.com 在本机常超时，改用 jsdelivr CDN（经测试可达）
RAW_BASE = "https://cdn.jsdelivr.net/gh/KyleBing/dict@master/book-json-sentence"
RAW_FALLBACK = "https://gh-proxy.com/https://raw.githubusercontent.com/KyleBing/dict/master/book-json-sentence"
CET4_FILES = ["CET4_1.json", "CET4_2.json", "CET4_3.json"]
CET6_FILES = ["CET6_1.json", "CET6_2.json", "CET6_3.json"]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "pet", "words.json")

# ---------------- 下载数据 ----------------
def fetch_via_git():
    tmp = tempfile.mkdtemp(prefix="dict_")
    try:
        subprocess.run(["git", "clone", "--depth", "1", REPO, tmp],
                        check=True, timeout=240, capture_output=True)
        folder = os.path.join(tmp, "book-json-sentence")
        data = {}
        for f in CET4_FILES + CET6_FILES:
            p = os.path.join(folder, f)
            with io.open(p, encoding="utf-8") as fh:
                data[f] = json.load(fh)
        return data
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

def _download_json(url):
    import urllib.request
    print("  下载 " + url)
    req = urllib.request.Request(url, headers={"User-Agent": "build-words/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.loads(r.read().decode("utf-8"))

def fetch_via_urllib():
    data = {}
    for f in CET4_FILES + CET6_FILES:
        url = RAW_BASE + "/" + f
        try:
            data[f] = _download_json(url)
            continue
        except Exception as e:
            print("  jsdelivr 失败：" + str(e)[:80] + "，尝试 ghproxy 镜像")
        data[f] = _download_json(RAW_FALLBACK + "/" + f)
    return data

def fetch_all():
    print("[1/3] 获取词库数据（jsdelivr CDN 下载）...")
    return fetch_via_urllib()

# ---------------- 归一化 ----------------
def normalize(entry):
    w = (entry.get("word") or "").strip()
    if not w:
        return None
    us = entry.get("us") or ""
    uk = entry.get("uk") or ""
    ph = us or uk
    trans = entry.get("translations") or []
    types = [t.get("type", "").strip() for t in trans if (t.get("type") or "").strip()]
    pos = "/".join(list(dict.fromkeys(types))) if types else ""
    parts = []
    for t in trans:
        ty = (t.get("type") or "").strip()
        cn = (t.get("translation") or "").strip()
        if not cn:
            continue
        parts.append((ty + " " + cn) if ty else cn)
    m = "；".join(parts)
    sents = entry.get("sentences") or []
    ex = sents[0].get("sentence", "").strip() if sents else ""
    ex_cn = sents[0].get("translation", "").strip() if sents else ""
    return {"w": w, "ph": ph, "pos": pos, "m": m, "ex": ex, "ex_cn": ex_cn}

def build_list(files, data):
    seen = set()
    out = []
    for f in files:
        for e in data.get(f, []):
            n = normalize(e)
            if not n:
                continue
            key = n["w"].lower()
            if key in seen:
                continue
            seen.add(key)
            out.append(n)
    return out

# ---------------- 语法 + 口语（手写） ----------------
GRAMMAR = [
    {"t": "to do vs doing", "d": "to do 表目的（尚未做）；doing 表伴随（已经做）。", "ex": "I stopped to smoke. / I stopped smoking.", "ex_cn": "停下来去抽烟。/ 戒烟了。"},
    {"t": "used to do vs be used to doing", "d": "used to do 表过去常常；be used to doing 表习惯于（to 是介词）。", "ex": "I used to get up early. / I am used to getting up early.", "ex_cn": "我过去常早起。/ 我习惯早起。"},
    {"t": "remember to do vs remember doing", "d": "remember to do 记得去做；remember doing 记得做过。", "ex": "Remember to lock the door. / I remember locking the door.", "ex_cn": "记得锁门。/ 我记得锁过门了。"},
    {"t": "forget to do vs forget doing", "d": "forget to do 忘了去做；forget doing 忘了做过。", "ex": "Don't forget to call. / I'll never forget seeing her.", "ex_cn": "别忘了打电话。/ 我永远不会忘记见过她。"},
    {"t": "try to do vs try doing", "d": "try to do 努力去做（有困难）；try doing 试着做做看（看效果）。", "ex": "Try to open it. / Try pressing the red button.", "ex_cn": "努力打开它。/ 试试按红色按钮。"},
    {"t": "mean to do vs mean doing", "d": "mean to do 打算做；mean doing 意味着。", "ex": "I mean to help. / Missing the bus means waiting.", "ex_cn": "我打算帮忙。/ 错过公交意味着要等。"},
    {"t": "regret to do vs regret doing", "d": "regret to do 遗憾要做（常接 inform/say）；regret doing 后悔做过。", "ex": "I regret to say... / I regret saying that.", "ex_cn": "我很遗憾地说…… / 我后悔那么说了。"},
    {"t": "go on to do vs go on doing", "d": "go on to do 接着做（另一件事）；go on doing 继续做（同一件事）。", "ex": "Go on to read. / Go on reading.", "ex_cn": "接着读（下一项）。/ 继续读（同一件）。"},
    {"t": "stop to do vs stop doing", "d": "stop to do 停下来去做；stop doing 停止做。", "ex": "He stopped to rest. / He stopped smoking.", "ex_cn": "他停下来休息。/ 他戒烟了。"},
    {"t": "can't help doing", "d": "can't help doing 忍不住做（help 后接动名词）。", "ex": "I can't help laughing.", "ex_cn": "我忍不住笑了。"},
    {"t": "be worth doing", "d": "值得做（用动名词主动表被动）。", "ex": "The book is worth reading.", "ex_cn": "这本书值得一读。"},
    {"t": "need doing = need to be done", "d": "动名词主动表被动，等于被动不定式。", "ex": "The window needs cleaning.", "ex_cn": "窗户需要清洁了。"},
    {"t": "consider doing", "d": "consider 后接动名词，不接 to do。", "ex": "I consider changing jobs.", "ex_cn": "我考虑换工作。"},
    {"t": "suggest doing / suggest that", "d": "suggest doing 或 suggest (that) sb (should) do（虚拟语气）。", "ex": "I suggest leaving now. / I suggest that we leave now.", "ex_cn": "我建议现在走。"},
    {"t": "allow doing vs allow sb to do", "d": "allow doing 允许某事；allow sb to do 允许某人做。", "ex": "We don't allow smoking. / We allow you to leave.", "ex_cn": "不准吸烟。/ 允许你走。"},
    {"t": "finish / enjoy / mind / practice + doing", "d": "这组动词后只接动名词。", "ex": "Finish reading / enjoy walking / mind opening / practice playing", "ex_cn": "读完 / 喜欢散步 / 介意开一下 / 练习弹奏"},
    {"t": "avoid / deny / admit / resist / delay + doing", "d": "这组动词后接动名词。", "ex": "avoid eating / denied stealing / admitted lying", "ex_cn": "避免吃 / 否认偷窃 / 承认撒谎"},
    {"t": "look forward to doing", "d": "这里的 to 是介词，接动名词。", "ex": "I look forward to seeing you.", "ex_cn": "我期待见到你。"},
    {"t": "be / get used to doing", "d": "习惯于（to 为介词）。", "ex": "She is used to working late.", "ex_cn": "她习惯加班。"},
    {"t": "devote ... to doing", "d": "to 为介词，接动名词。", "ex": "He devotes himself to teaching.", "ex_cn": "他投身教学。"},
    {"t": "object to / be opposed to doing", "d": "to 为介词，接动名词。", "ex": "I object to changing the plan.", "ex_cn": "我反对改变计划。"},
    {"t": "pay attention to doing", "d": "to 为介词，接动名词。", "ex": "Pay attention to listening.", "ex_cn": "注意听。"},
    {"t": "in addition to doing", "d": "除……之外（to 为介词）。", "ex": "In addition to reading, he writes.", "ex_cn": "除了阅读，他还写作。"},
    {"t": "It's no use / no good doing", "d": "做……没用（后接动名词）。", "ex": "It's no use crying.", "ex_cn": "哭也没用。"},
    {"t": "There is no point in doing", "d": "做……没意义。", "ex": "There's no point in arguing.", "ex_cn": "争论没意义。"},
    {"t": "have difficulty (in) doing", "d": "做……有困难（in 可省）。", "ex": "I have difficulty sleeping.", "ex_cn": "我入睡困难。"},
    {"t": "spend time doing / be busy doing", "d": "spend...doing 花（时间）做；be busy doing 忙于做。", "ex": "He spent an hour reading. / He is busy reading.", "ex_cn": "他读了一小时。/ 他正忙着读。"},
    {"t": "the + 比较级 ..., the + 比较级 ...", "d": "越……越……（前句用部分倒装）。", "ex": "The harder you work, the luckier you get.", "ex_cn": "越努力越幸运。"},
    {"t": "as ... as ... / not so ... as ...", "d": "同级比较；否定常用 not so ... as。", "ex": "as busy as a bee / not so easy as it looks", "ex_cn": "像蜜蜂一样忙 / 不如看起来容易"},
    {"t": "so ... that ... / such ... that ...", "d": "so + 形/副 + that；such + 名词短语 + that。", "ex": "so tired that... / such a day that...", "ex_cn": "太累以至于……/ 如此(好)的一天以至于……"},
    {"t": "neither ... nor ... / either ... or ...", "d": "两者皆不 / 二者之一；谓语就近一致。", "ex": "Neither he nor I am right.", "ex_cn": "他和我都不对。"},
    {"t": "not only ... but also ...", "d": "不仅……而且……；谓语就近一致。", "ex": "Not only you but also he is invited.", "ex_cn": "不仅你，他也被邀请了。"},
    {"t": "would rather ... than ...", "d": "宁愿……也不……（后接动词原形）。", "ex": "I would rather walk than wait.", "ex_cn": "我宁愿走也不愿等。"},
    {"t": "prefer to do rather than do", "d": "宁愿做……而不做……。", "ex": "I prefer to stay rather than go.", "ex_cn": "我宁愿留下也不去。"},
    {"t": "It is ... that ...（强调句）", "d": "It is/was + 被强调部分 + that + 其余。", "ex": "It was Tom that broke the window.", "ex_cn": "是汤姆打破了窗户。"},
    {"t": "虚拟语气：suggest/insist/demand + (should) do", "d": "建议/坚持/要求类动词后从句用 should + 动词原形（should 可省）。", "ex": "I insist that he (should) go.", "ex_cn": "我坚持要他去。"},
    {"t": "虚拟语气：wish + 过去时/过去完成时", "d": "wish + 过去时表对现在的愿望；+ 过去完成时表对过去的愿望。", "ex": "I wish I were you. / I wish I had studied.", "ex_cn": "但愿我是你。/ 但愿我学过。"},
    {"t": "if 虚拟：与现在/过去/将来事实相反", "d": "现在：did, would do；过去：had done, would have done；将来：were to do。", "ex": "If I had time, I would go.", "ex_cn": "如果我有空，我就去。"},
    {"t": "It is high time (that) sb did", "d": "早该做某事了（从句用过去时）。", "ex": "It's high time we left.", "ex_cn": "我们早该走了。"},
    {"t": "情态动词表推测：must/may/can't + have done", "d": "must have done 一定做了；can't have done 不可能做过。", "ex": "He must have left. / He can't have done it.", "ex_cn": "他一定走了。/ 他不可能做过。"},
    {"t": "used to do 的反义疑问/否定", "d": "否定 didn't use to / usedn't to；疑问用 did ... use to。", "ex": "He didn't use to smoke, did he?", "ex_cn": "他过去不抽烟，是吧？"},
    {"t": "倒装：Never/Hardly/Seldom + 助动词 + 主语", "d": "否定副词置首，部分倒装。", "ex": "Never have I seen such a film.", "ex_cn": "我从没看过这样的电影。"},
    {"t": "Not until ... did ...", "d": "not until 置首，主句部分倒装。", "ex": "Not until then did he realize it.", "ex_cn": "直到那时他才意识到。"},
    {"t": "Only + 状语 + 部分倒装", "d": "only 修饰状语置首时主句倒装。", "ex": "Only then did I understand.", "ex_cn": "那时我才明白。"},
    {"t": "So / Nor + 助动词 + 主语", "d": "So do I 我也是；Nor/Neither do I 我也不。", "ex": "He likes tea. So do I. / I don't, nor does she.", "ex_cn": "他喜欢茶，我也是。/ 我不，她也不。"},
    {"t": "定语从句：which vs that", "d": "非限定性定语从句用 which 不用 that；介词后只用 which/whom。", "ex": "The book, which is mine, is new.", "ex_cn": "这本书是我的，是新的。"},
    {"t": "定语从句：who/whom/whose", "d": "人作主语 who，作宾 whom（可省），表所属 whose。", "ex": "The girl whose father is a doctor...", "ex_cn": "父亲是医生的那个女孩……"},
    {"t": "非谓语：done vs doing 作定语", "d": "done 表被动/完成；doing 表主动/进行。", "ex": "a broken cup / a developing country", "ex_cn": "破杯子 / 发展中国家"},
    {"t": "独立主格：名词 + 分词（状语）", "d": "自带逻辑主语的分词结构，表伴随/原因/时间。", "ex": "Weather permitting, we'll go.", "ex_cn": "天气允许的话，我们就去。"},
    {"t": "as 引导让步状语：adj/副 + as + S + V", "d": "表“尽管”（倒装式让步）。", "ex": "Tired as he was, he kept working.", "ex_cn": "他虽累，仍坚持工作。"},
]

SLANG = [
    {"en": "What's up?", "cn": "怎么了 / 最近怎样", "note": "比 How are you 随意，朋友间常用"},
    {"en": "How's it going?", "cn": "最近怎么样", "note": "日常问候，回答可用 Not bad / Can't complain"},
    {"en": "Long time no see.", "cn": "好久不见", "note": "口语化的中式英语，已被广泛接受"},
    {"en": "It's been a while.", "cn": "好一阵没见了", "note": "久别重逢时说"},
    {"en": "No way!", "cn": "不会吧 / 不可能", "note": "表惊讶或拒绝"},
    {"en": "You're kidding!", "cn": "你在开玩笑吧", "note": "表难以置信，同义 Are you serious?"},
    {"en": "Got it. / I see.", "cn": "明白了", "note": "确认听懂对方的话"},
    {"en": "Sounds good.", "cn": "听起来不错", "note": "赞同对方提议"},
    {"en": "Makes sense.", "cn": "有道理", "note": "表示理解对方说法"},
    {"en": "My bad.", "cn": "我的错", "note": "主动认小错的轻松说法"},
    {"en": "No worries.", "cn": "没关系 / 别担心", "note": "回应道歉或叫人别在意"},
    {"en": "It's on me.", "cn": "我请客", "note": "买单时说，同义 This is my treat"},
    {"en": "Go ahead.", "cn": "请便 / 去吧", "note": "允许对方做某事"},
    {"en": "Hang on. / Hold on.", "cn": "稍等 / 等一下", "note": "让人稍候"},
    {"en": "Take your time.", "cn": "慢慢来", "note": "叫人别着急"},
    {"en": "Break a leg!", "cn": "祝你好运", "note": "演出/比赛前祝捷的幽默说法"},
    {"en": "Piece of cake.", "cn": "小菜一碟", "note": "形容很容易"},
    {"en": "Under the weather.", "cn": "身体不适", "note": "说感觉不太舒服"},
    {"en": "Call it a day.", "cn": "今天就到这吧", "note": "结束一天工作"},
    {"en": "Keep in touch.", "cn": "保持联系", "note": "告别时说"},
    {"en": "Drop me a line.", "cn": "给我发个消息", "note": "让人有空联系你"},
    {"en": "Hit the books.", "cn": "用功读书", "note": "指开始学习/复习"},
    {"en": "Hit the sack.", "cn": "去睡觉", "note": "口语的“上床”"},
    {"en": "Out of the blue.", "cn": "突然 / 出乎意料", "note": "形容毫无预兆地发生"},
    {"en": "Once in a blue moon.", "cn": "极少 / 千载难逢", "note": "形容很少发生"},
    {"en": "Break the ice.", "cn": "打破僵局", "note": "开场破冰、活跃气氛"},
    {"en": "Cost an arm and a leg.", "cn": "极贵", "note": "形容价格很高"},
    {"en": "Cut corners.", "cn": "偷工减料 / 走捷径", "note": "为省事降低质量"},
    {"en": "On the same page.", "cn": "达成共识 / 理解一致", "note": "团队合作常用"},
    {"en": "You're pulling my leg.", "cn": "你在逗我吧", "note": "表示不信对方玩笑"},
    {"en": "Spill the beans.", "cn": "泄露秘密", "note": "把内情说出来"},
    {"en": "By the way.", "cn": "顺便说一下", "note": "话题转换或补充"},
    {"en": "So far so good.", "cn": "目前还好", "note": "进展到现在的评价"},
    {"en": "It depends.", "cn": "看情况", "note": "不一口否定，视条件而定"},
    {"en": "Beats me.", "cn": "难倒我了 / 不知道", "note": "口语表达“我也不知道”"},
    {"en": "Give me a hand.", "cn": "帮我一把", "note": "请求帮忙"},
    {"en": "Keep an eye on.", "cn": "留意 / 照看", "note": "让人照看某物/某人"},
    {"en": "Let it go.", "cn": "顺其自然 / 放下", "note": "叫人别再纠结"},
    {"en": "No big deal.", "cn": "没什么大不了", "note": "淡化事情严重性"},
    {"en": "Right on time.", "cn": "正点 / 准时", "note": "夸赞准时"},
    {"en": "Take it easy.", "cn": "别紧张 / 放轻松", "note": "安慰或告别时用"},
    {"en": "You name it.", "cn": "应有尽有 / 你说得出都有", "note": "强调种类齐全"},
    {"en": "You bet.", "cn": "当然 / 肯定", "note": "肯定回答，比 sure 更强调"},
    {"en": "Way to go!", "cn": "干得好", "note": "鼓励/称赞别人"},
    {"en": "Fingers crossed.", "cn": "祈祷好运", "note": "食指交叉表祝福"},
    {"en": "Time flies.", "cn": "时间飞逝", "note": "感叹时间过得快"},
    {"en": "I'm in.", "cn": "算我一个 / 我加入", "note": "答应参加某事"},
    {"en": "Sleep on it.", "cn": "考虑一晚再决定", "note": "叫人别急着答复"},
    {"en": "Up to you.", "cn": "由你决定", "note": "把选择权交给对方"},
    {"en": "Bear with me.", "cn": "请稍作忍耐", "note": "请求对方耐心等一下"},
    {"en": "Out of the question vs out of question", "cn": "绝不可能 / 毫无疑问", "note": "注意区分：有 the=不可能，无 the=肯定"},
]

def main():
    data = fetch_all()
    cet4 = build_list(CET4_FILES, data)
    cet6 = build_list(CET6_FILES, data)
    print("[2/3] 归一化去重完成：CET4=%d, CET6=%d" % (len(cet4), len(cet6)))
    out = {"cet4": cet4, "cet6": cet6, "grammar": GRAMMAR, "slang": SLANG}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with io.open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False)
    size_kb = os.path.getsize(OUT) / 1024
    print("[3/3] 写入 %s（%.1f KB）" % (OUT, size_kb))
    print("grammar=%d 条，slang=%d 条" % (len(GRAMMAR), len(SLANG)))

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("构建失败：" + str(e), file=sys.stderr)
        sys.exit(1)
