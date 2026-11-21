import { useState, useEffect, useRef } from "react";
import { Heart, X, Search, ChevronLeft, ChevronRight, Check, ArrowRight,
         Home, User, Building2, Star, Bell, BarChart2, Plus, Trash2 } from "lucide-react";
import { signUp, signIn, signOut, getCurrentUser, saveManager, getAllManagers, saveSeekerProfile, getSeekerProfile, addLike, getManager, supabase, getMessages, sendMessage, subscribeMessages, addCondition, getConditions, setBanned, addInquiry } from "./supabaseClient";


// ── Tokens ─────────────────────────────────────────────────────────────────
const T = {
  primary:"#FF5244", like:"#34C759", pass:"#FF3B30",
  bg:"#F2F2F7", card:"#FFFFFF", text:"#1C1C1E", sub:"#8E8E93",
  border:"rgba(0,0,0,0.09)",
};

// ── 16 Coach types ──────────────────────────────────────────────────────────
const COACH = {
  ISBR:{name:"熱血の高校野球の監督",desc:"手順と規律が全て。真剣に向き合ってくれる"},
  ISBF:{name:"実直なプロ球団のコーチ",desc:"データで的確に指示。選手の事情もちゃんと考慮する"},
  ISCR:{name:"情熱のバスケの監督",desc:"チームで戦うことに全力。仲間意識と規律が共存する"},
  ISCF:{name:"頼れるサッカーの監督",desc:"試合後は全員でご飯。困ったら真っ先に動く"},
  IMBR:{name:"職人肌の水泳のコーチ",desc:"フォームを丁寧に直す。静かだが確かな信頼がある"},
  IMBF:{name:"穏やかなテニスのコーチ",desc:"優しく丁寧に教える。見守り方が上手い"},
  IMCR:{name:"面倒見のいい親方",desc:"弟子を大切にしながら稽古は手を抜かない。飯も一緒"},
  IMCF:{name:"みんなの育成の名手",desc:"才能を見抜いて伸ばす。チームの空気が温かい"},
  DSBR:{name:"孤高の陸上のコーチ",desc:"自分で考えさせる。記録への妥協はない"},
  DSBF:{name:"マイペースなペースメーカー",desc:"黙ってそばにいてくれる。それだけで十分"},
  DSCR:{name:"熱狂のチームの名将",desc:"任せながら、仲間への責任だけは一緒に取る"},
  DSCF:{name:"自由奔放なフットサルの先輩",desc:"練習は自由。全力で楽しむことが一番大事"},
  DMBR:{name:"静かな戦術家",desc:"静かに分析して任せる。勝因も敗因も言葉少なに語る"},
  DMBF:{name:"理想のコーチ",desc:"信じて任せる。ケアは完璧。制約は最低限"},
  DMCR:{name:"情深いチームビルダー",desc:"絆を作ることが仕事。大切なルールは一緒に守る"},
  DMCF:{name:"伝説の恩師",desc:"引退後も会いに行きたくなる。一生ものの出会い"},
};

const AXES = [
  {label:"教え方", l:"指示 (I)", r:"委任 (D)", lc:"I", rc:"D"},
  {label:"伝え方", l:"率直 (S)", r:"配慮 (M)", lc:"S", rc:"M"},
  {label:"距離感", l:"ドライ (B)", r:"コミュ (C)", lc:"B", rc:"C"},
  {label:"ルール",  l:"厳格 (R)", r:"柔軟 (F)", lc:"R", rc:"F"},
];

const QUIZ = [
  {axis:0, q:"新しい業務を初めて教わる時、どちらが安心する？",
   a:"「まずはこの手順通りにやってみて」と、1から10まで明確に指示される",
   b:"「大体の流れはこれ。あとは自分のやりやすいように進めてみて」と任される"},
  {axis:0, q:"バイト初日、言われてモチベーションが上がるのは？",
   a:"「マニュアルがしっかりあるから、その通りにやれば絶対に大丈夫だよ」",
   b:"「慣れてきたら、君のアイデアや工夫もどんどんお店に取り入れていきたいな」"},
  {axis:1, q:"ミスでクレームが起きた。どう指導されたい？",
   a:"「何が原因だった？ 次からこう改善しよう」と感情を挟まず事実と対策だけを言われる",
   b:"「びっくりしたね、大丈夫？」とまずフォローの言葉をかけられる"},
  {axis:1, q:"働きぶりへの評価、どう伝えられると納得する？",
   a:"「ここが足りない。ここを直せばもっと良くなる」とストレートに指摘される",
   b:"「ここはすごく良かったよ。あとはここを直せると完璧」と良い部分と一緒に優しく伝えられる"},
  {axis:2, q:"ピーク後のシフト終了。タイムカードを切った後は？",
   a:"「お疲れ様でした！」と挨拶し、サッと着替えて自分の時間を過ごしたい",
   b:"バックヤードで他のスタッフや店長と「今日ヤバかったね〜」と少し雑談して息を抜きたい"},
  {axis:2, q:"バイト先の人との「休日の関わり方」の理想は？",
   a:"バイトはバイト。プライベートの遊びや飲み会はなくていい",
   b:"バイト先で友達を作りたい。休日に一緒に遊びに行ったりするのも好きだ"},
  {axis:3, q:"シフト後に外せない予定が入った時のルール、どちらが良い？",
   a:"「代わりの人を自分で見つけない限り休めない」という厳しいルール",
   b:"「店長に相談すれば、なんとか調整してくれる」という柔軟なルール"},
  {axis:3, q:"身だしなみや遅刻に対するペナルティについてどう思う？",
   a:"ルールは明確で厳しい方がいい。一部のルーズな人が許される不公平な環境はストレスだ",
   b:"ガチガチのルールで縛られるのは息苦しい。状況に合わせてある程度大目に見てほしい"},
];

// Manager-perspective quiz. Same axis order and A/B pole convention as QUIZ:
// A = left pole (I/S/B/R), B = right pole (D/M/C/F). Answers feed calcType unchanged.
const MGR_QUIZ = [
  {axis:0, q:"新人にレジや品出しを教えるとき、あなたのやり方は？",
   a:"手順を1つずつ、この通りにやってと明確に教える",
   b:"大まかな流れだけ伝えて、あとは本人のやり方に任せる"},
  {axis:0, q:"仕事の進め方について、スタッフにどう関わる？",
   a:"マニュアルを整備して、その通りにやってもらう",
   b:"慣れてきたら本人の工夫やアイデアを積極的に取り入れる"},
  {axis:1, q:"スタッフのミスでクレームが起きたとき、まず何を伝える？",
   a:"何が原因かを整理して、次の改善策を淡々と伝える",
   b:"まず「大丈夫？」と声をかけて、落ち着かせてから話す"},
  {axis:1, q:"スタッフの働きぶりを評価するとき、どう伝える？",
   a:"足りない点をストレートに指摘して、改善を求める",
   b:"良かった点を認めたうえで、優しく改善点を添える"},
  {axis:2, q:"シフトが終わったスタッフに対して、あなたは？",
   a:"お疲れさま、と送り出す。あとは本人の時間",
   b:"少し雑談したり、今日どうだったと声をかけたりする"},
  {axis:2, q:"スタッフとの勤務時間外の関わりについては？",
   a:"仕事は仕事。プライベートには踏み込まない",
   b:"食事に誘ったり、相談に乗ったり、距離が近い方だ"},
  {axis:3, q:"スタッフが急に休みたいと言ってきたときの対応は？",
   a:"基本は代わりを見つけてもらう。ルールは全員に公平に",
   b:"事情を聞いて、こちらでなんとか調整することも多い"},
  {axis:3, q:"身だしなみや遅刻へのルールについての考えは？",
   a:"ルールは明確で厳格に。全員に等しく適用する",
   b:"状況に応じて柔軟に。事情があればある程度は許容する"},
];

// Peer-assessment quiz. Answered by students who already work at the shop, about
// their manager. Same axis order and A/B pole convention as QUIZ and MGR_QUIZ:
// A = left pole (I/S/B/R), B = right pole (D/M/C/F). Answers feed calcType unchanged.
const PEER_QUIZ = [
  {axis:0, q:"新しい仕事を教わったとき、店長のやり方は？",
   a:"手順を1つずつ、この通りにやってと具体的に教えてくれた",
   b:"大まかな流れだけ伝えて、あとは自分のやり方に任せてくれた"},
  {axis:0, q:"普段の仕事の進め方について、店長はどう関わってくる？",
   a:"マニュアルやルールに沿ってやることを求めてくる",
   b:"こちらの工夫やアイデアを取り入れてくれる"},
  {axis:1, q:"ミスやクレームが起きたとき、店長がまず言うのは？",
   a:"何が原因だったかを整理して、次の改善策を淡々と伝えてくる",
   b:"まず「大丈夫？」と声をかけて、落ち着かせてくれる"},
  {axis:1, q:"働きぶりへの評価の伝え方は？",
   a:"足りない点をストレートに指摘してくる",
   b:"良かった点を認めたうえで、やわらかく改善点を伝えてくれる"},
  {axis:2, q:"シフトが終わったとき、店長は？",
   a:"お疲れさま、と送り出してくれる。あとは自分の時間",
   b:"少し雑談したり、今日どうだったと声をかけてくれる"},
  {axis:2, q:"勤務時間外の関わり方は？",
   a:"仕事は仕事。プライベートには踏み込んでこない",
   b:"食事に誘われたり相談に乗ってくれたり、距離が近い"},
  {axis:3, q:"急に休みたいと伝えたときの対応は？",
   a:"基本は代わりを見つけるよう言われる。ルールは全員に同じ",
   b:"事情を聞いて、店長の側で調整してくれることが多い"},
  {axis:3, q:"身だしなみや遅刻へのルールは？",
   a:"明確で厳格。全員に等しく適用されている",
   b:"状況に応じて柔軟。事情があればある程度は許容される"},
];

function calcType(answers) {
  const bc = [0,0,0,0];
  answers.forEach((a,i) => { if(a==="B") bc[QUIZ[i].axis]++; });
  const code = bc.map((n,i) => n>=1 ? AXES[i].rc : AXES[i].lc).join("");
  const values = bc.map(n => n===0?15:n===1?55:85);
  return { code, values };
}

function compatScore(seekerValues, managerValues) {
  const diffs = seekerValues.map((v,i) => Math.abs(v - managerValues[i]));
  const avg = diffs.reduce((a,b)=>a+b,0)/diffs.length;
  return Math.round(100 - avg * 0.7);
}

// ── Sample Managers ─────────────────────────────────────────────────────────
const SAMPLE = [
  { id:"s1", name:"田中 美咲", age:28, shop:"スターバックス 渋谷店", genre:"カフェ", area:"渋谷",
    years:4, staffCount:12, pay:1200, retention:87, rating:4.8, reviews:23, env:{relations:4.5, shift:3.9, stamina:3.2, n:9},
    catchphrase:"失敗しても大丈夫！一緒に成長しよう",
    habit:"「どんまい、次いこ！」", avoid:"「報連相なしの行動」",
    teamComments:["すごく親切！","一緒に成長できた◎","雰囲気いい！"],
    mbti:{ code:"DMCF", values:[68,78,72,60] },
    photoUrl:"https://i.pravatar.cc/300?img=5",
    storePhotoUrl:"https://picsum.photos/seed/101/640/400",
    bg:"#D1FAE5", ac:"#15803D", initials:"MT", ownerEmail:"misaki.tanaka@example.com", recruiting:true, recruitRoles:["ホール","レジ","ドリンク作り"] },
  { id:"s2", name:"鈴木 健太", age:34, shop:"ファミリーマート 新宿店", genre:"コンビニ", area:"新宿",
    years:6, staffCount:8, pay:1100, retention:72, rating:4.2, reviews:41, env:{relations:3.4, shift:4.4, stamina:3.8, n:6},
    catchphrase:"自分のペースでどうぞ。困ったら聞いて",
    habit:"「まあ、なんとかなるよ」", avoid:"「突然のシフト変更の連絡なし」",
    teamComments:["気楽に働ける","夜間OKで助かる","自由な職場"],
    mbti:{ code:"DSBF", values:[88,28,22,78] },
    photoUrl:"https://i.pravatar.cc/300?img=33",
    storePhotoUrl:"https://picsum.photos/seed/202/640/400",
    bg:"#DBEAFE", ac:"#1D4ED8", initials:"SK", ownerEmail:"kenta.suzuki@example.com", recruiting:true, recruitRoles:["レジ","品出し","夜間スタッフ"] },
  { id:"s3", name:"佐藤 陽子", age:31, shop:"タリーズ 表参道店", genre:"カフェ", area:"表参道",
    years:5, staffCount:10, pay:1180, retention:91, rating:4.6, reviews:18, env:{relations:4.7, shift:3.6, stamina:3.4, n:7},
    catchphrase:"バイト終わりにみんなでごはん行こ！",
    habit:"「一緒にやろう！」", avoid:"「一人で抱え込むこと」",
    teamComments:["みんな仲いい！","ご飯行ける！","楽しすぎる◎"],
    mbti:{ code:"DMCF", values:[55,75,92,65] },
    photoUrl:"https://i.pravatar.cc/300?img=47",
    storePhotoUrl:"https://picsum.photos/seed/303/640/400",
    bg:"#FEF3C7", ac:"#B45309", initials:"SY", ownerEmail:"yoko.sato@example.com", recruiting:false, recruitRoles:["ホール","バリスタ"] },
  { id:"s4", name:"山田 大輔", age:38, shop:"マクドナルド 渋谷店", genre:"ファスト", area:"渋谷",
    years:10, staffCount:20, pay:1150, retention:58, rating:3.8, reviews:67, env:{relations:3.1, shift:2.9, stamina:2.2, n:14},
    catchphrase:"熱く一緒にがんばろう！",
    habit:"「もう一回！」", avoid:"「言い訳」",
    teamComments:["体力つく！","スピード感◎","慣れると楽しい"],
    mbti:{ code:"ISBR", values:[18,15,38,20] },
    photoUrl:"https://i.pravatar.cc/300?img=57",
    storePhotoUrl:"https://picsum.photos/seed/404/640/400",
    bg:"#FEE2E2", ac:"#B91C1C", initials:"YD", ownerEmail:"daisuke.yamada@example.com", recruiting:true, recruitRoles:["キッチン","カウンター"] },
  { id:"s5", name:"中村 さゆり", age:26, shop:"ガスト 中野店", genre:"ファミレス", area:"中野",
    years:3, staffCount:15, pay:1130, retention:85, rating:4.5, reviews:29, env:{relations:4.2, shift:4.0, stamina:3.0, n:8},
    catchphrase:"一つひとつ丁寧に教えるので安心してね",
    habit:"「一緒に確認しよう」", avoid:"「黙って失敗すること」",
    teamComments:["丁寧に教えてくれる","未経験でも安心◎","質問しやすい！"],
    mbti:{ code:"IMCR", values:[22,72,58,32] },
    photoUrl:"https://i.pravatar.cc/300?img=23",
    storePhotoUrl:"https://picsum.photos/seed/505/640/400",
    bg:"#EDE9FE", ac:"#7C3AED", initials:"NS", ownerEmail:"sayuri.nakamura@example.com", recruiting:true, recruitRoles:["ホール","キッチン","デザート"] },
];

// Standard MBTI, entered by the student as free self-reported info. This is
// separate from the 4-axis バイト価値観タイプ used for matching.
const MBTI_TYPES = [
  "INTJ","INTP","ENTJ","ENTP",
  "INFJ","INFP","ENFJ","ENFP",
  "ISTJ","ISFJ","ESTJ","ESFJ",
  "ISTP","ISFP","ESTP","ESFP",
];

const GENRES = ["カフェ","コンビニ","ファスト","ファミレス","アパレル","書店","その他"];
const AREAS  = ["国立","国分寺","立川","渋谷","新宿","その他"];
const EMOJIS = ["😞","😐","🙂","😊","🤩"];

// Bi-weekly condition check questions (per shop). These three axes are also what
// the shop's 職場環境 card shows to other students, averaged across everyone who
// works there. All three are scored 1–5 in the same direction: higher is better.
// 体力面の余裕 is asked positively ("無理なく働けているか") so the emoji scale reads
// the same way as the other two — it is the reverse of "思ったより体力的にしんどい".
const CONDITION_QUESTIONS = [
  { key:"relations", label:"人間関係の良さは？", short:"人間関係の良さ", hint:"店長・スタッフとの居心地" },
  { key:"shift",     label:"シフトの融通はきく？", short:"シフトの融通", hint:"希望の出しやすさ、交代のしやすさ" },
  { key:"stamina",   label:"体力面の余裕は？", short:"体力面の余裕", hint:"高いほど無理なく働けている" },
];

// ── Storage helpers ─────────────────────────────────────────────────────────
async function stGet(key, shared=false) {
  try { const r=await window.storage.get(key,shared); return r?JSON.parse(r.value):null; }
  catch { return null; }
}
async function stSet(key, val, shared=false) {
  try { await window.storage.set(key, JSON.stringify(val), shared); } catch {}
}

// ── Auth helpers (DEMO ONLY) ────────────────────────────────────────────────
// NOTE: In production, NEVER store raw passwords in the browser. Auth must be
// handled server-side with hashing (bcrypt/argon2). This is a demo stub so the
// login/signup flow can be shown end-to-end. Passwords are kept in shared
// key-value storage keyed by email, purely for the prototype.
function validatePassword(pw) {
  if (!pw || pw.length < 5) return "パスワードは5文字以上にしてください";
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return "英字と数字を両方含めてください";
  return null;
}
function validateEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email||"")) return "メールアドレスの形式が正しくありません";
  return null;
}
async function getCredentials() {
  return (await stGet("credentials", true)) || {};
}
function genVerifyCode() {
  return String(Math.floor(100000 + Math.random()*900000)); // 6-digit
}
async function registerCredential(email, password, role, verifyCode) {
  const creds = await getCredentials();
  creds[email.toLowerCase()] = { password, role, verified:false, verifyCode };
  await stSet("credentials", creds, true);
}
async function markVerified(email) {
  const creds = await getCredentials();
  const rec = creds[email.toLowerCase()];
  if (rec) { rec.verified = true; await stSet("credentials", creds, true); }
}
async function setCredentialPassword(email, password) {
  const creds = await getCredentials();
  const rec = creds[email.toLowerCase()];
  if (rec) { rec.password = password; await stSet("credentials", creds, true); }
}
async function verifyCredential(email, password) {
  const creds = await getCredentials();
  const rec = creds[email.toLowerCase()];
  if (!rec) return { ok:false, reason:"not_found" };
  if (rec.password !== password) return { ok:false, reason:"wrong_password" };
  if (!rec.verified) return { ok:false, reason:"unverified" };
  return { ok:true, role:rec.role };
}
// Builds the verification email (demo: shown on screen instead of actually sent)
function buildVerifyEmail({ email, code }) {
  return {
    to: email,
    subject: "【Tencho】メールアドレスの確認",
    body:
`Tenchoへの登録ありがとうございます。

以下の確認コードを画面に入力して、登録を完了してください。

　確認コード：${code}

このコードは30分間有効です。
心当たりがない場合はこのメールを破棄してください。

Tencho｜給与より先に、人を選ぶ。`,
  };
}
async function logVerifyEmail(email, code) {
  const mail = buildVerifyEmail({ email, code });
  const outbox = (await stGet("mail_outbox")) || [];
  await stSet("mail_outbox", [{ ...mail, sentAt:new Date().toISOString(), kind:"verify" }, ...outbox]);
}
// Admin passcode (demo). In production this is a server-side secret.
const ADMIN_PASSCODE = "tencho2026";

// ── Match & demo-mail helpers ───────────────────────────────────────────────
// One-directional flow: the seeker LIKEs a manager, the LIKE lands in the
// manager's dashboard, and a match forms only when the manager likes back.
// See tencho_mailer.js for the real email-sending template.

function buildMatchEmail({ seekerName, seekerEmail, manager, compat }) {
  const ct = COACH[manager.mbti.code] || {};
  return {
    to: seekerEmail || "（メール未登録）",
    subject: `【Tencho】${manager.shop} の店長とマッチしました！`,
    body:
`${seekerName || "あなた"} さん

おめでとうございます！
${manager.shop} の ${manager.name} さんとマッチが成立しました。

―――――――――――――――
🏆 監督タイプ：${ct.name || manager.mbti.code}（${manager.mbti.code}）
📍 店舗：${manager.shop}
💰 時給：¥${manager.pay}
🤝 あなたとの相性：${compat}%
―――――――――――――――

次のステップ：
アプリの「マイページ > マッチ一覧」から店長へメッセージを送れます。
まずは気軽に、シフトの相談や職場の雰囲気について聞いてみましょう。

―――――――――――――――
Tencho｜給与より先に、人を選ぶ。
このメールは自動送信されています。`,
  };
}

// Chat is keyed per manager×seeker PAIR so that one manager talking to several
// seekers doesn't collide into a single thread.
function pairKey(managerId, seekerId) {
  return `chat_${managerId}__${seekerId}`;
}

// When a seeker LIKEs a manager, we record a real "incoming like" that the
// manager will see on their dashboard. This is the seeker-side half of the
// one-directional flow: seeker reaches out, manager decides later.
async function addIncomingLike(manager) {
  const seekerName  = await stGet("seeker_name");
  const fullProfile = await stGet("seeker_full_profile");
  const seekerType  = await stGet("seeker_type");
  const seekerEmail = fullProfile?.email || (await stGet("seeker_email")) || "";
  if (!seekerEmail) return;
  const compat = seekerType ? compatScore(seekerType.values, manager.mbti.values) : (manager.compat||75);
  const record = {
    id: seekerEmail,                       // stable seeker identity
    seekerEmail,
    name: seekerName || "学生",
    faculty: [fullProfile?.year, fullProfile?.faculty].filter(Boolean).join(" ") || "",
    code: seekerType?.code || "",
    values: seekerType?.values || [50,50,50,50],
    compat,
    pr: fullProfile?.prTags || [],
    managerId: manager.id,
    likedAt: new Date().toISOString(),
  };
  // Shared store: one list of incoming likes per manager id.
  const all = (await stGet("incoming_likes", true)) || {};
  const list = all[manager.id] || [];
  // Replace any prior like from the same seeker, then prepend.
  all[manager.id] = [record, ...list.filter(x=>x.seekerEmail!==seekerEmail)];
  await stSet("incoming_likes", all, true);
}

// Remove a seeker's pending incoming like from a manager (used on un-LIKE).
async function removeIncomingLike(managerId, seekerEmail) {
  const all = (await stGet("incoming_likes", true)) || {};
  if (!all[managerId]) return;
  all[managerId] = all[managerId].filter(x=>x.seekerEmail!==seekerEmail);
  await stSet("incoming_likes", all, true);
}

// Create a match. Called from the MANAGER side when they like a seeker back.
// Both sides converge on the same match shape and pair-keyed chat.
async function recordMatch({ manager, seeker, compat }) {
  const seekerEmail = seeker.seekerEmail;
  const email = buildMatchEmail({ seekerName: seeker.name, seekerEmail, manager, compat });
  const match = {
    id: `match_${manager.id}__${seekerEmail}`,
    managerId: manager.id,
    managerName: manager.name,
    shop: manager.shop,
    seekerEmail,
    seekerName: seeker.name,
    code: manager.mbti.code,
    compat,
    matchedAt: new Date().toISOString(),
    email,
  };
  const existing = (await stGet("matches")) || [];
  if (existing.some(x=>x.id===match.id)) return null; // no duplicate pair
  await stSet("matches", [match, ...existing]);

  // Seed the greeting into the PAIR-keyed chat thread.
  const ck = pairKey(manager.id, seekerEmail);
  const existingChat = (await stGet(ck)) || [];
  if (existingChat.length === 0) {
    await stSet(ck, [
      { from:"manager", text:`${seeker.name}さん、マッチありがとう！${manager.shop}の${manager.name}です。気軽に質問してね。`, at:new Date().toISOString() },
    ]);
  }

  const outbox = (await stGet("mail_outbox")) || [];
  await stSet("mail_outbox", [{ ...email, sentAt:new Date().toISOString(), matchId:match.id }, ...outbox]);
  return match;
}

// ── Review helpers ──────────────────────────────────────────────────────────
// Reviews are stored in Supabase (shared), so all users see aggregated ratings.
async function getReviews(managerId) {
  if (String(managerId).startsWith("s")) {
    // サンプル店はローカルのまま
    return (await stGet(`reviews_${managerId}`, true)) || [];
  }
  try {
    const { data } = await supabase
      .from("reviews").select("*").eq("manager_id", managerId)
      .order("created_at", { ascending: false });
    return (data||[]).map(r=>({ rating:r.rating, tags:r.tags||[], body:r.body, at:r.created_at }));
  } catch(e) { console.log("getReviews:", e.message); return []; }
}
async function addReview(managerId, review) {
  if (!String(managerId).startsWith("s")) {
    try {
      const me = await supabase.auth.getUser();
      await supabase.from("reviews").insert({
        manager_id: managerId,
        author_id: me?.data?.user?.id || null,
        rating: review.rating || 0,
        tags: review.tags || [],
        body: review.body || review.text || "",
      });
    } catch(e) { console.log("addReview:", e.message); }
  }
  return await getReviews(managerId);
}
function reviewAggregate(reviews) {
  if (!reviews || reviews.length===0) return { avg:0, count:0 };
  const sum = reviews.reduce((a,r)=>a+(r.rating||0),0);
  return { avg: Math.round((sum/reviews.length)*10)/10, count: reviews.length };
}

// ── Peer type helpers (他己評価) ─────────────────────────────────────────────
// Students who already work at a shop answer PEER_QUIZ about their manager.
// One row per (manager, author); re-answering overwrites the previous one.
// Sample shops (id starts with "s") stay in local shared storage.
async function getPeerTypes(managerId) {
  if (String(managerId).startsWith("s")) {
    const all = (await stGet(`peer_types_${managerId}`, true)) || {};
    return Object.values(all);
  }
  try {
    const { data } = await supabase
      .from("peer_types").select("*").eq("manager_id", managerId)
      .order("created_at", { ascending: false });
    return (data||[]).map(r=>({ code:r.code, values:r.values||[], authorId:r.author_id, at:r.created_at }));
  } catch(e) { console.log("getPeerTypes:", e.message); return []; }
}

async function addPeerType(managerId, answers) {
  const result = calcType(answers);
  if (String(managerId).startsWith("s")) {
    const myKey = (await stGet("seeker_email")) || "local";
    const all = (await stGet(`peer_types_${managerId}`, true)) || {};
    all[myKey] = { ...result, authorId: myKey, at: new Date().toISOString() };
    await stSet(`peer_types_${managerId}`, all, true);
    return result;
  }
  try {
    const me = await supabase.auth.getUser();
    const uid = me?.data?.user?.id;
    if (!uid) return result;
    await supabase.from("peer_types").upsert({
      manager_id: managerId, author_id: uid,
      answers, code: result.code, values: result.values,
      updated_at: new Date().toISOString(),
    }, { onConflict: "manager_id,author_id" });
  } catch(e) { console.log("addPeerType:", e.message); }
  return result;
}

// Has the current user already rated this manager?
async function getMyPeerType(managerId) {
  if (String(managerId).startsWith("s")) {
    const myKey = (await stGet("seeker_email")) || "local";
    const all = (await stGet(`peer_types_${managerId}`, true)) || {};
    return all[myKey] || null;
  }
  try {
    const me = await supabase.auth.getUser();
    const uid = me?.data?.user?.id;
    if (!uid) return null;
    const { data } = await supabase.from("peer_types")
      .select("code, values").eq("manager_id", managerId).eq("author_id", uid).maybeSingle();
    return data ? { code: data.code, values: data.values||[] } : null;
  } catch { return null; }
}

// Average the four axis values across all raters, then derive the code from the
// averaged values so the aggregate type matches the bars shown next to it.
function peerTypeAggregate(list) {
  if (!list || list.length===0) return { code:"", values:[], count:0 };
  const n = list.length;
  const values = [0,1,2,3].map(i =>
    Math.round(list.reduce((a,p)=>a+((p.values||[])[i] ?? 50), 0) / n));
  const code = values.map((v,i)=> v>=50 ? AXES[i].rc : AXES[i].lc).join("");
  return { code, values, count: n };
}

// How far the staff view sits from the manager's own answers (0–100, lower = closer).
function typeGap(selfValues, peerValues) {
  if (!selfValues?.length || !peerValues?.length) return null;
  const diffs = selfValues.map((v,i)=>Math.abs(v - (peerValues[i] ?? 50)));
  return Math.round(diffs.reduce((a,b)=>a+b,0) / diffs.length);
}

// "指示 (I)" → "指示"
function poleName(axisIdx, right) {
  const a = AXES[axisIdx];
  return (right ? a.r : a.l).replace(/\s*\(.+\)\s*$/, "");
}

// ── Manager feedback summary ────────────────────────────────────────────────
// Aggregates what students left behind (reviews, condition checks, peer type)
// into numbers plus a short rule-based summary. Individual comments are never
// surfaced here — only counts, averages and the derived sentences.
function buildFeedbackSummary({ reviews=[], conditions=[], peers=[], selfValues=[] }) {
  const rv = reviewAggregate(reviews);

  // Tag frequency across all reviews
  const tagCount = {};
  reviews.forEach(r => (r.tags||[]).forEach(t => { tagCount[t] = (tagCount[t]||0)+1; }));
  const topTags = Object.entries(tagCount).sort((a,b)=>b[1]-a[1]).slice(0,3);

  // Condition checks: [satisfaction, relationship] on a 1–5 scale
  const condAvg = CONDITION_QUESTIONS.map((_,i)=>{
    const vals = conditions.map(c=>(c.scores||[])[i]).filter(v=>typeof v === "number");
    if (!vals.length) return null;
    return Math.round((vals.reduce((a,b)=>a+b,0)/vals.length)*10)/10;
  });
  // Overall = mean of the three axes, same as the card shows
  const condOverall = condAvg.every(v=>v!==null)
    ? Math.round((condAvg.reduce((a,b)=>a+b,0)/condAvg.length)*10)/10 : null;

  // Trend: newest half vs oldest half of each answer's own 3-axis mean
  const satSeries = conditions
    .slice().sort((a,b)=>new Date(a.at)-new Date(b.at))
    .map(c=>{
      const v = (c.scores||[]).filter(x=>typeof x === "number");
      return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null;
    }).filter(v=>v!==null);
  let trend = null;
  if (satSeries.length >= 4) {
    const half = Math.floor(satSeries.length/2);
    const older = satSeries.slice(0, half);
    const newer = satSeries.slice(half);
    const d = (newer.reduce((a,b)=>a+b,0)/newer.length) - (older.reduce((a,b)=>a+b,0)/older.length);
    trend = d >= 0.4 ? "up" : d <= -0.4 ? "down" : "flat";
  }

  const peer = peerTypeAggregate(peers);
  const gap = peer.count>0 ? typeGap(selfValues, peer.values) : null;

  // Axes where the staff view differs enough to be worth naming
  const axisNotes = [];
  if (peer.count>0 && selfValues?.length === 4) {
    AXES.forEach((ax,i)=>{
      const sv = selfValues[i] ?? 50;
      const pv = peer.values[i] ?? 50;
      if (Math.abs(pv - sv) < 25) return;
      const selfRight = sv >= 50;
      const peerRight = pv >= 50;
      axisNotes.push({
        axis: ax.label,
        diff: Math.abs(pv - sv),
        flipped: selfRight !== peerRight,
        text: selfRight !== peerRight
          ? `「${ax.label}」は自己申告では${poleName(i, selfRight)}寄りですが、スタッフからは${poleName(i, peerRight)}寄りに見えています。`
          : `「${ax.label}」は方向は一致していますが、スタッフからはより${poleName(i, peerRight)}寄りに見えています。`,
      });
    });
    axisNotes.sort((a,b)=>b.diff-a.diff);
  }

  // Rule-based summary sentences
  const lines = [];
  if (rv.count === 0 && conditions.length === 0 && peer.count === 0) {
    lines.push("まだ学生からのフィードバックが集まっていません。マッチした学生がクチコミやコンディションチェックに答えると、ここに傾向が表示されます。");
  } else {
    if (rv.count > 0) {
      const mood = rv.avg >= 4.3 ? "高い評価が集まっています"
                 : rv.avg >= 3.5 ? "おおむね好意的に受け止められています"
                 : rv.avg >= 2.5 ? "評価が分かれています"
                 : "厳しい評価が目立ちます";
      lines.push(`クチコミ${rv.count}件の平均は${rv.avg}で、${mood}。`);
      if (topTags.length > 0) {
        lines.push(`よく選ばれた項目は${topTags.map(([t,c])=>`${t}（${c}件）`).join("、")}です。`);
      }
    }
    if (condOverall !== null) {
      const t = trend === "up" ? "最近は上向きです"
              : trend === "down" ? "最近は下がり気味です"
              : "大きな変動はありません";
      lines.push(`在籍者アンケート${conditions.length}件の総合は${condOverall}／5で、${t}。`
        + `内訳は${CONDITION_QUESTIONS.map((q,i)=>`${q.short}${condAvg[i]}`).join("、")}です。`);
      // Call out the weakest axis so the manager knows where to start
      const lowIdx = condAvg.indexOf(Math.min(...condAvg));
      if (condAvg[lowIdx] < 3) {
        lines.push(`いちばん低いのは「${CONDITION_QUESTIONS[lowIdx].short}」（${condAvg[lowIdx]}）です。ここが続くと離職につながりやすいので、早めに話を聞くことをおすすめします。`);
      } else if (condAvg[lowIdx] < 3.5) {
        lines.push(`相対的に弱いのは「${CONDITION_QUESTIONS[lowIdx].short}」（${condAvg[lowIdx]}）です。`);
      }
    }
    if (peer.count > 0) {
      lines.push(`スタッフ${peer.count}人から見たタイプは${peer.code}（${COACH[peer.code]?.name||""}）です。`);
      if (axisNotes.length === 0) {
        lines.push("自己申告とスタッフの見え方はおおむね一致しています。");
      } else {
        axisNotes.slice(0,2).forEach(n=>lines.push(n.text));
      }
    }
  }

  return { rv, topTags, condAvg, condOverall, trend, peer, gap, axisNotes, lines,
           conditionCount: conditions.length };
}

// ── Workplace environment scores (在籍者アンケート) ───────────────────────────
// conditions rows are private to the author and the manager, so the per-shop
// averages come from a security-definer RPC that returns aggregates only.
async function getEnvScoresMap() {
  try {
    const { data, error } = await supabase.rpc("manager_env_scores");
    if (error) throw error;
    const map = {};
    (data||[]).forEach(r=>{
      map[r.manager_id] = {
        relations: Number(r.relations), shift: Number(r.shift_flex),
        stamina: Number(r.stamina), n: r.n,
      };
    });
    return map;
  } catch(e) { console.log("manager_env_scores:", e.message); return {}; }
}

// ── Notifications helpers ───────────────────────────────────────────────────
// Builds the notification feed with STABLE timestamps so unread detection works.
async function buildNotifications() {
  const matches   = (await stGet("matches")) || [];
  const condition = (await stGet("condition_history")) || [];
  const feed = [];

  matches.forEach(mt=>{
    feed.push({
      id:`match_${mt.managerId}`, type:"match", icon:"💘", at:mt.matchedAt,
      title:`${mt.shop} とマッチしました`,
      body:`相性${mt.compat}%。メッセージを送ってみましょう。`,
      action:"mypage",
    });
  });

  matches.forEach(mt=>{
    const entries = condition.filter(c=>c.shopId===mt.managerId);
    const last = entries[0] ? new Date(entries[0].date) : null;
    const days = last ? Math.floor((Date.now()-last.getTime())/86400000) : null;
    if (last===null || days>=14) {
      // Stable timestamp: last check date, or the match date if never checked.
      const at = last ? last.toISOString() : mt.matchedAt;
      feed.push({
        id:`reminder_${mt.managerId}_${at}`, type:"reminder", icon:"🔔", at,
        title:`${mt.shop} のコンディションチェック`,
        body: last===null ? "働き始めの様子を記録しましょう" : `前回から${days}日。そろそろ記録しましょう。`,
        action:"mypage",
      });
    }
  });

  feed.push({
    id:"welcome", type:"info", icon:"👋", at:"2026-01-01T00:00:00.000Z",
    title:"Tenchoへようこそ",
    body:"店長を探して、気になる人にLIKEを送りましょう。",
    action:"search",
  });

  feed.sort((a,b)=> new Date(b.at) - new Date(a.at));
  return feed;
}

async function getUnreadCount() {
  const feed = await buildNotifications();
  const lastRead = await stGet("notifications_last_read");
  const lastTime = lastRead ? new Date(lastRead).getTime() : 0;
  return feed.filter(n => new Date(n.at).getTime() > lastTime).length;
}

async function markNotificationsRead() {
  await stSet("notifications_last_read", new Date().toISOString());
}

// ── Chat helpers ────────────────────────────────────────────────────────────
// All chat helpers take the match object so they can build the manager×seeker
// pair key. Older matches may lack seekerEmail; fall back to a legacy key.
function chatKeyFor(match) {
  return match.seekerEmail ? pairKey(match.managerId, match.seekerEmail) : `chat_${match.managerId}`;
}
async function getChat(match) {
  return (await stGet(chatKeyFor(match))) || [];
}
async function sendChat(match, from, text) {
  const thread = await getChat(match);
  const next = [...thread, { from, text, at:new Date().toISOString() }];
  await stSet(chatKeyFor(match), next);
  return next;
}
// Mark a chat as read (from a given viewer's perspective) at "now".
async function markChatRead(match, viewer) {
  await stSet(`chatread_${viewer}_${chatKeyFor(match)}`, new Date().toISOString());
}
// Count messages from the OTHER party newer than the viewer's last-read time.
async function chatUnreadCount(match, viewer) {
  const thread = await getChat(match);
  const lastRead = await stGet(`chatread_${viewer}_${chatKeyFor(match)}`);
  const lastTime = lastRead ? new Date(lastRead).getTime() : 0;
  const other = viewer==="seeker" ? "manager" : "seeker";
  return thread.filter(m => m.from===other && new Date(m.at).getTime() > lastTime).length;
}
// Total unread across a list of matches for a viewer.
async function totalChatUnread(matches, viewer) {
  let total = 0;
  for (const mt of matches) total += await chatUnreadCount(mt, viewer);
  return total;
}

// ── Shared UI atoms ─────────────────────────────────────────────────────────
function Btn({ label, onClick, variant="primary", size="md", full=false, disabled=false }) {
  const bg = variant==="primary"?T.primary:variant==="ghost"?"transparent":"#F2F2F7";
  const color = variant==="primary"?"#fff":T.text;
  const border = variant==="outline"?`1.5px solid ${T.border}`:"none";
  const pad = size==="sm"?"8px 16px":"13px 24px";
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background:bg, color, border, padding:pad,
      borderRadius:50, fontSize:size==="sm"?12:14, fontWeight:700,
      cursor:disabled?"not-allowed":"pointer", width:full?"100%":"auto",
      opacity:disabled?0.5:1, display:"inline-flex", alignItems:"center", justifyContent:"center", gap:6,
    }}>{label}</button>
  );
}

function Field({ label, value, onChange, type="text", placeholder="", required=false, hint="" }) {
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
        <label style={{ fontSize:12, fontWeight:600, color:T.sub }}>
          {label}{required && <span style={{ color:T.primary, marginLeft:3 }}>*</span>}
        </label>
        {hint && <span style={{ fontSize:11, color:T.sub }}>{hint}</span>}
      </div>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        style={{ width:"100%", boxSizing:"border-box", padding:"11px 13px",
          border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:14, color:T.text,
          background:"#fff", outline:"none", fontFamily:"inherit" }}/>
    </div>
  );
}

function SelectField({ label, value, onChange, options, required=false }) {
  return (
    <div style={{ marginBottom:16 }}>
      <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:5 }}>
        {label}{required && <span style={{ color:T.primary, marginLeft:3 }}>*</span>}
      </label>
      <select value={value} onChange={e=>onChange(e.target.value)} style={{
        width:"100%", padding:"11px 13px", border:`1.5px solid ${T.border}`,
        borderRadius:10, fontSize:14, color:value?T.text:T.sub,
        background:"#fff", outline:"none", appearance:"none", fontFamily:"inherit" }}>
        <option value="">選択してください</option>
        {options.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function Textarea({ label, value, onChange, placeholder="", maxLen, required=false }) {
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
        <label style={{ fontSize:12, fontWeight:600, color:T.sub }}>
          {label}{required && <span style={{ color:T.primary, marginLeft:3 }}>*</span>}
        </label>
        {maxLen && <span style={{ fontSize:11, color:value.length>maxLen*0.9?T.primary:T.sub }}>{value.length}/{maxLen}</span>}
      </div>
      <textarea value={value} onChange={e=>onChange(e.target.value.slice(0,maxLen||9999))} placeholder={placeholder} rows={3}
        style={{ width:"100%", boxSizing:"border-box", padding:"11px 13px",
          border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:14, color:T.text,
          background:"#fff", outline:"none", resize:"vertical", fontFamily:"inherit" }}/>
    </div>
  );
}

function PhotoUpload({ label, value, onChange, hint="", aspect="1" }) {
  const inputRef = useRef(null);
  function handleFile(e) {
    const file = e.target.files?.[0];
    if(!file) return;
    if(file.size > 4*1024*1024) { alert("画像は4MB以下にしてください"); return; }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result); // base64 data URL
    reader.readAsDataURL(file);
  }
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ fontSize:12, fontWeight:600, color:T.sub, marginBottom:6 }}>
        {label}{hint && <span style={{ fontWeight:400, marginLeft:6 }}>{hint}</span>}
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} style={{ display:"none" }}/>
      {value ? (
        <div style={{ position:"relative", borderRadius:12, overflow:"hidden",
          aspectRatio:aspect, background:"#F2F2F7" }}>
          <img src={value} alt={label} style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
          <button onClick={()=>onChange("")} style={{ position:"absolute", top:8, right:8,
            width:30, height:30, borderRadius:"50%", background:"rgba(0,0,0,0.55)",
            border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Trash2 size={15} color="#fff"/>
          </button>
        </div>
      ) : (
        <button onClick={()=>inputRef.current?.click()} style={{ width:"100%", aspectRatio:aspect,
          maxHeight:160, border:`1.5px dashed ${T.border}`, borderRadius:12, background:"#FAFAFA",
          cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center",
          justifyContent:"center", gap:6, color:T.sub }}>
          <Plus size={24}/>
          <span style={{ fontSize:12, fontWeight:600 }}>写真をアップロード</span>
        </button>
      )}
    </div>
  );
}

function Avatar({ m, size=56, round=false }) {
  const [err, setErr] = useState(false);
  const radius = round ? "50%" : size*0.22;
  if (err || !m.photoUrl) return (
    <div style={{ width:size, height:size, borderRadius:radius, background:m.ac,
      display:"flex", alignItems:"center", justifyContent:"center",
      color:"#fff", fontSize:size*0.3, fontWeight:700, flexShrink:0 }}>
      {m.initials}
    </div>
  );
  return (
    <img src={m.photoUrl} alt={m.name} onError={()=>setErr(true)}
      style={{ width:size, height:size, borderRadius:radius,
        objectFit:"cover", objectPosition:"center top", flexShrink:0 }}/>
  );
}

function CompatCircle({ value, size=56 }) {
  const sw=4, r=(size-sw*2)/2, circ=2*Math.PI*r;
  const offset=circ*(1-value/100);
  const color=value>=80?T.like:value>=60?"#FF9F0A":T.pass;
  return (
    <div style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} style={{ transform:"rotate(-90deg)", position:"absolute", top:0, left:0, display:"block" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#EFEFEF" strokeWidth={sw}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
          strokeWidth={sw} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"/>
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center" }}>
        <span style={{ fontSize:size>50?12:10, fontWeight:700, color, lineHeight:1 }}>{value}%</span>
        <span style={{ fontSize:8, color:T.sub }}>相性</span>
      </div>
    </div>
  );
}

function AxisBars({ values, code, ac, compact=false }) {
  return (
    <div>
      {AXES.map((ax,i)=>(
        <div key={i} style={{ marginBottom:compact?5:7 }}>
          {!compact && <div style={{ fontSize:9, color:T.sub, marginBottom:2 }}>{ax.label}</div>}
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontSize:9, width:46, textAlign:"right", flexShrink:0,
              color:values[i]<50?ac:T.sub, fontWeight:values[i]<50?600:400 }}>{ax.l}</span>
            <div style={{ flex:1, height:3, background:"#ECECEC", borderRadius:2, position:"relative" }}>
              <div style={{ position:"absolute", top:"50%", left:`${values[i]}%`,
                width:10, height:10, borderRadius:"50%", background:ac,
                border:"2px solid #fff", transform:"translate(-50%,-50%)",
                boxShadow:"0 0 0 1px rgba(0,0,0,0.07)" }}/>
            </div>
            <span style={{ fontSize:9, width:46, flexShrink:0,
              color:values[i]>=50?ac:T.sub, fontWeight:values[i]>=50?600:400 }}>{ax.r}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Self vs staff view on the same 4 bars ───────────────────────────────────
// Filled dot = the manager's own answers (自己評価), hollow dot = the average of
// staff answers (他者評価). The grey stretch between them shows the gap.
function TypeCompare({ selfValues, peer, ac, compact=false }) {
  const has = peer?.count>0;
  const dot = { position:"absolute", top:"50%", borderRadius:"50%", transform:"translate(-50%,-50%)" };
  return (
    <div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:"4px 12px", fontSize:9, color:T.sub, marginBottom:compact?6:10 }}>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}>
          <span style={{ width:9, height:9, borderRadius:"50%", background:ac }}/>自己評価
        </span>
        <span style={{ display:"flex", alignItems:"center", gap:4, opacity:has?1:0.5 }}>
          <span style={{ width:10, height:10, borderRadius:"50%", background:"#fff",
            border:`2px solid ${T.text}`, boxSizing:"border-box" }}/>
          他者評価{has ? `（スタッフ${peer.count}人の平均）` : "（まだありません）"}
        </span>
      </div>
      {AXES.map((ax,i)=>{
        const sv = selfValues?.[i] ?? 50;
        const pv = has ? (peer.values?.[i] ?? 50) : null;
        return (
          <div key={i} style={{ marginBottom:compact?7:10 }}>
            <div style={{ fontSize:9, color:T.sub, marginBottom:3 }}>{ax.label}</div>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <span style={{ fontSize:9, width:46, textAlign:"right", flexShrink:0, color:T.sub }}>{ax.l}</span>
              <div style={{ flex:1, height:3, background:"#ECECEC", borderRadius:2, position:"relative" }}>
                {pv!==null && (
                  <div style={{ position:"absolute", top:0, height:3, background:"rgba(0,0,0,0.18)",
                    left:`${Math.min(sv,pv)}%`, width:`${Math.abs(sv-pv)}%` }}/>
                )}
                <div style={{ ...dot, left:`${sv}%`, width:10, height:10, background:ac,
                  border:"2px solid #fff", boxShadow:"0 0 0 1px rgba(0,0,0,0.07)", zIndex:1 }}/>
                {pv!==null && (
                  <div style={{ ...dot, left:`${pv}%`, width:12, height:12, background:"transparent",
                    border:`2px solid ${T.text}`, boxSizing:"border-box", zIndex:2 }}/>
                )}
              </div>
              <span style={{ fontSize:9, width:46, flexShrink:0, color:T.sub }}>{ax.r}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── 3-axis workplace radar (人間関係 / シフト融通 / 体力余裕, each 1–5) ─────────
// `size` sets the drawing box; pass fill to let it scale to its container
// instead (used on the swipe card, where the leftover height varies by font).
// Pass `labels` to name each corner — without them a triangle alone doesn't say
// which vertex is which axis.
function EnvRadar({ values, labels, size=110, color=T.primary, fill=false }) {
  const W = labels ? 200 : 110;
  const H = labels ? 158 : 110;
  const cx = W/2;
  const cy = labels ? 80 : 55;
  const r  = labels ? 52 : 45;
  // Apex at the top, then clockwise: 0 = top, 1 = bottom right, 2 = bottom left.
  const angle = i => (-Math.PI/2) + i * (2*Math.PI/3);
  const pt = (i, ratio) => [
    cx + Math.cos(angle(i)) * r * ratio,
    cy + Math.sin(angle(i)) * r * ratio,
  ];
  const ring = ratio => [0,1,2].map(i=>pt(i,ratio).join(",")).join(" ");
  const shape = [0,1,2].map(i=>{
    const v = Math.max(0, Math.min(5, values[i] ?? 0));
    return pt(i, v/5).join(",");
  }).join(" ");

  // Label anchors, placed just outside each vertex
  const labelAt = [
    { x: cx,              y: cy - r - 10, anchor:"middle" },
    { x: cx + r*0.87 + 6, y: cy + r*0.5 + 24, anchor:"middle" },
    { x: cx - r*0.87 - 6, y: cy + r*0.5 + 24, anchor:"middle" },
  ];

  const dims = fill
    ? { width:"100%", height:"100%", preserveAspectRatio:"xMidYMid meet" }
    : { width:size, height: labels ? Math.round(size*H/W) : size };

  return (
    <svg {...dims} viewBox={`0 0 ${W} ${H}`} style={{ display:"block" }}>
      {[1, 0.66, 0.33].map(ratio=>(
        <polygon key={ratio} points={ring(ratio)} fill="none" stroke="#E5E5EA" strokeWidth="1"/>
      ))}
      {[0,1,2].map(i=>{
        const [x,y] = pt(i,1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#EFEFF4" strokeWidth="1"/>;
      })}
      <polygon points={shape} fill={color} fillOpacity="0.17" stroke={color} strokeWidth="2.5"
        strokeLinejoin="round"/>
      {[0,1,2].map(i=>{
        const v = Math.max(0, Math.min(5, values[i] ?? 0));
        const [x,y] = pt(i, v/5);
        return <circle key={i} cx={x} cy={y} r="3" fill={color}/>;
      })}
      {labels && labels.map((lab,i)=>(
        <text key={i} x={labelAt[i].x} y={labelAt[i].y} textAnchor={labelAt[i].anchor}
          fontSize="10" fill={T.text} fontWeight="700"
          style={{ fontFamily:"inherit" }}>
          {lab}
          <tspan fill={color} dx="4" fontWeight="800">{values[i]}</tspan>
        </text>
      ))}
    </svg>
  );
}

// Overall score for a shop = the mean of the three axes.
function envOverall(env) {
  if (!env) return null;
  const vals = [env.relations, env.shift, env.stamina].filter(v=>typeof v === "number");
  if (vals.length < 3) return null;
  return Math.round((vals.reduce((a,b)=>a+b,0)/3)*10)/10;
}

function TypeCard({ code, values, ac, bg }) {
  const ct = COACH[code] || { name:"", desc:"" };
  return (
    <div style={{ background:bg, borderRadius:14, padding:"14px 16px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
        <div>
          <div style={{ fontSize:10, fontWeight:600, color:ac, marginBottom:3 }}>🏆 監督タイプ</div>
          <div style={{ fontSize:15, fontWeight:700, color:ac }}>{ct.name}</div>
          <div style={{ fontSize:11, color:T.sub, marginTop:3, lineHeight:1.5 }}>{ct.desc}</div>
        </div>
        <span style={{ fontFamily:"monospace", fontWeight:800, fontSize:14,
          letterSpacing:2, color:ac, opacity:0.7, flexShrink:0 }}>{code}</span>
      </div>
      <AxisBars values={values} code={code} ac={ac}/>
    </div>
  );
}

// ── TopBar ──────────────────────────────────────────────────────────────────
function TopBar({ title, onBack, onBell }) {
  return (
    <div style={{ background:"#fff", padding:"14px 20px", borderBottom:`1px solid ${T.border}`,
      display:"flex", alignItems:"center", gap:12,
      position:"sticky", top:0, zIndex:100 }}>
      {onBack && (
        <button onClick={onBack} style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex" }}>
          <ChevronLeft size={22} color={T.text}/>
        </button>
      )}
      <span style={{ fontSize:16, fontWeight:700, color:T.text }}>{title}</span>
      <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:14 }}>
        {onBell && (
          <button onClick={onBell} style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex" }}>
            <Bell size={20} color={T.text}/>
          </button>
        )}
        <span style={{ fontSize:20, fontWeight:900, color:T.primary }}>Tencho</span>
      </div>
    </div>
  );
}

// ── BottomNav ───────────────────────────────────────────────────────────────
function BottomNav({ page, nav, role }) {
  const [unread, setUnread] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);

  // Recompute unread whenever the active page changes (e.g. after visiting お知らせ)
  useEffect(()=>{ (async()=>{
    if (role==="manager") { setUnread(0); setChatUnread(0); return; }
    try { setUnread(await getUnreadCount()); } catch { setUnread(0); }
    try {
      const matches = (await stGet("matches")) || [];
      setChatUnread(await totalChatUnread(matches, "seeker"));
    } catch { setChatUnread(0); }
  })(); },[page, role]);

  const seekerItems = [
    { key:"search",  icon:<Search size={22}/>,    label:"探す" },
    { key:"profile", icon:<User size={22}/>,      label:"プロフィール", badge:unread },
    { key:"mypage",  icon:<BarChart2 size={22}/>, label:"マイページ", badge:chatUnread },
  ];
  const managerItems = [
    { key:"dashboard", icon:<BarChart2 size={22}/>, label:"ダッシュボード" },
    { key:"manager",   icon:<Plus size={22}/>,      label:"店舗を追加" },
  ];
  const items = role==="manager" ? managerItems : seekerItems;
  return (
    <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)",
      width:"100%", maxWidth:480, background:"#fff", borderTop:`1px solid ${T.border}`,
      display:"flex", zIndex:200, paddingBottom:"env(safe-area-inset-bottom)" }}>
      {items.map(it=>(
        <button key={it.key} onClick={()=>nav(it.key)} style={{
          flex:1, padding:"10px 0", border:"none", background:"none", cursor:"pointer",
          display:"flex", flexDirection:"column", alignItems:"center", gap:3,
          color: page===it.key ? T.primary : T.sub,
        }}>
          <div style={{ position:"relative", display:"flex" }}>
            {it.icon}
            {it.badge>0 && (
              <span style={{ position:"absolute", top:-4, right:-6,
                minWidth:16, height:16, borderRadius:8, background:T.primary,
                color:"#fff", fontSize:9, fontWeight:800, lineHeight:"16px",
                textAlign:"center", padding:"0 4px", boxSizing:"border-box",
                border:"1.5px solid #fff" }}>
                {it.badge>9?"9+":it.badge}
              </span>
            )}
          </div>
          <span style={{ fontSize:10, fontWeight:600 }}>{it.label}</span>
        </button>
      ))}
    </div>
  );
}

// ══ TERMS OF SERVICE ═════════════════════════════════════════════════════════
const TERMS_UPDATED = "2026年1月";
const TERMS_SECTIONS = [
  { h:"第1条（本規約の適用）", body:[
    "本規約は、Tencho（以下「本サービス」）の提供条件および本サービスの利用に関する運営者と利用者との権利義務関係を定めるものです。",
    "利用者は、本サービスを利用することにより本規約に同意したものとみなされます。本サービスは現在、一橋大学およびその周辺エリアを対象とした試験運用（PoC）段階にあり、機能・仕様は予告なく変更されることがあります。",
  ]},
  { h:"第2条（定義）", body:[
    "「求職者」とは、本サービスを通じてアルバイト先を探す学生等の利用者をいいます。",
    "「店長」とは、本サービスを通じてスタッフを募集する店舗の担当者をいいます。",
    "「マッチング」とは、求職者と店長が相互に関心を示した状態をいいます。",
    "「タイプ診断」とは、本サービスが提供する4軸の質問に基づく人格傾向の可視化機能をいい、その結果は相性の目安であって働きやすさを保証するものではありません。",
  ]},
  { h:"第3条（利用登録）", body:[
    "利用希望者は、本規約に同意し、運営者の定める方法により利用登録を申請するものとします。",
    "登録にあたっては、正確かつ最新の情報を提供しなければなりません。虚偽の情報が判明した場合、運営者は登録を拒否し、または登録を取り消すことができます。",
    "本サービスは主に学生を対象としています。求職者として登録できるのは、原則として在学中の学生に限ります。",
  ]},
  { h:"第4条（アカウント管理）", body:[
    "利用者は、自己の責任においてメールアドレスおよびパスワードを管理するものとします。",
    "パスワードの管理不十分、第三者の使用等による損害の責任は利用者が負い、運営者は一切の責任を負いません。",
  ]},
  { h:"第5条（タイプ診断・マッチングについて）", body:[
    "タイプ診断の結果および相性スコアは、店長の自己申告や利用者の回答に基づく参考情報です。実際の職場環境や人間関係を保証するものではありません。",
    "マッチングの成立は雇用契約の成立を意味しません。実際の雇用条件・採用の可否は、店舗と求職者の間で別途決定されるものとします。",
    "本サービスは求職者と店長の出会いの場を提供するものであり、労働契約の当事者とはなりません。",
  ]},
  { h:"第6条（コンディションチェック）", body:[
    "本サービスは、就業後の定着を支援する目的で、定期的なコンディション記録機能を提供します。",
    "記録された内容は、職場環境の改善提案や、必要に応じた店舗・求職者への働きかけのために、運営者が利用することがあります。",
    "コンディションの記録は任意であり、その内容の正確性について利用者が責任を負うものではありません。",
  ]},
  { h:"第7条（禁止事項）", body:[
    "利用者は、本サービスの利用にあたり、次の行為をしてはなりません。",
    "・法令または公序良俗に違反する行為",
    "・虚偽の情報を登録する行為、なりすまし行為",
    "・他の利用者に対する誹謗中傷、ハラスメント、差別的言動",
    "・本サービスを通じて知り得た他の利用者の情報を目的外に利用する行為",
    "・求人・求職と無関係な勧誘、営業、宗教活動、政治活動",
    "・本サービスの運営を妨害する行為、不正アクセス",
  ]},
  { h:"第8条（利用制限およびアカウント停止）", body:[
    "運営者は、利用者が本規約に違反した場合、または本サービスの適切な運営のために必要と判断した場合、事前の通知なく、当該利用者の本サービスの利用を制限し、またはアカウントを停止（BAN）することができます。",
    "運営者は、本条に基づき運営者が行った措置により利用者に生じた損害について、一切の責任を負いません。",
  ]},
  { h:"第9条（個人情報の取扱い）", body:[
    "運営者は、利用者の個人情報を、本サービスの提供、マッチングの仲介、機能改善の目的の範囲内で適切に取り扱います。",
    "運営者は、法令に基づく場合を除き、利用者の同意なく個人情報を第三者に提供しません。ただし、マッチングの性質上、プロフィールとして登録された情報は他の利用者に表示されます。",
    "試験運用段階では、サービス改善のために利用状況が分析されることがあります。",
  ]},
  { h:"第10条（免責事項）", body:[
    "運営者は、本サービスに関して、利用者間または利用者と第三者との間で生じたトラブルについて、一切の責任を負いません。",
    "運営者は、本サービスが完全性、正確性、有用性等を有することを保証するものではありません。",
    "本サービスは試験運用段階であり、データの消失やサービスの中断が生じる可能性があります。",
  ]},
  { h:"第11条（規約の変更）", body:[
    "運営者は、必要と判断した場合には、利用者に通知することなくいつでも本規約を変更することができます。変更後の規約は、本サービス上に表示された時点から効力を生じます。",
  ]},
  { h:"第12条（準拠法・裁判管轄）", body:[
    "本規約の解釈にあたっては、日本法を準拠法とします。本サービスに関して紛争が生じた場合には、運営者の所在地を管轄する裁判所を専属的合意管轄とします。",
  ]},
];

function TermsBody() {
  return (
    <div>
      <div style={{ fontSize:11, color:T.sub, marginBottom:20 }}>最終更新：{TERMS_UPDATED}</div>
      {TERMS_SECTIONS.map((s,i)=>(
        <div key={i} style={{ marginBottom:22 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:8 }}>{s.h}</div>
          {s.body.map((p,j)=>(
            <p key={j} style={{ fontSize:12.5, color:"#444", lineHeight:1.75, margin:"0 0 6px" }}>{p}</p>
          ))}
        </div>
      ))}
      <div style={{ marginTop:8, padding:"14px 16px", background:"#F7F7F7", borderRadius:12,
        fontSize:11, color:T.sub, lineHeight:1.7 }}>
        本サービスは一橋大生による試験運用プロジェクト（PoC）です。本規約はデモ用に作成された参考文書であり、実サービス化にあたっては専門家の確認を経た正式な規約に置き換えられます。
      </div>
    </div>
  );
}

// ══ アプリ紹介ガイド（初回ようこそ＆メニューからの見返し 両対応）══════════════
function GuidePage({ role, mode, nav, onDone }) {
  const [step, setStep] = useState(0);
  const isManager = role === "manager";

  // 店長版・学生版で内容を出し分け
  const slides = isManager ? [
    { emoji:"🏪", title:"Tenchoへようこそ", lead:"給与より先に、人を選ぶ。",
      body:"Tenchoは、店長の人柄と職場の空気で学生とつながる、人格マッチング型のバイト募集です。条件だけで選ばれて早期離職…を防ぎ、定着までサポートします。" },
    { emoji:"😟", title:"こんな悩み、ありませんか？", lead:"「すぐ辞める」の繰り返し",
      body:"アルバイトの早期離職の多くは、時給ではなく「職場の空気・人間関係が合わなかった」こと。求人媒体は条件しか伝えられないので、ミスマッチが起きやすいのです。" },
    { emoji:"📝", title:"使い方① プロフィール登録", lead:"お店の魅力を届ける",
      body:"お店の情報と、あなたのマネジメントスタイル診断（8問）に答えるだけ。募集職種も設定できます。時給以外の「働きやすさ」や人柄が学生に伝わります。" },
    { emoji:"💚", title:"使い方② LIKEした学生を選ぶ", lead:"あなたが選ぶ側",
      body:"あなたに興味を持った学生からLIKEが届きます。相性スコアと人柄を見て、いいなと思えばLIKEを返すだけ。両想いでマッチが成立します。" },
    { emoji:"💬", title:"使い方③ マッチ後にやりとり", lead:"そのまま面談・採用へ",
      body:"マッチした学生とアプリ内でメッセージを交わせます。採用後も、スタッフのコンディションを定期チェックできるので、辞める前に気づけます。" },
  ] : [
    { emoji:"🙋", title:"Tenchoへようこそ", lead:"給与より先に、人を選ぶ。",
      body:"Tenchoは、店長の人柄で選ぶ新しいバイト探し。時給や場所だけじゃなく、「どんな店長のもとで働くか」で選べるから、入ってからのミスマッチが減ります。" },
    { emoji:"😟", title:"バイト選び、こんな失敗ない？", lead:"人間関係でしんどい…",
      body:"せっかく始めたバイトも、店長や職場の雰囲気が合わずに辞めてしまうことが多いもの。求人票では、そこがいちばん分からない部分でした。" },
    { emoji:"🧭", title:"使い方① タイプ診断", lead:"あなたに合う店長がわかる",
      body:"8問の診断に答えると、あなたと相性のいい店長タイプがわかります。プロフィールと希望条件も登録して、ぴったりの職場を探しましょう。" },
    { emoji:"💚", title:"使い方② 気になる店長にLIKE", lead:"人柄で選ぶ",
      body:"店長のカードをスワイプして、いいなと思ったらLIKE。相性スコアや店長の人柄、口コミを見て選べます。店長がLIKEを返すとマッチ成立です。" },
    { emoji:"💬", title:"使い方③ マッチしたら相談", lead:"応募の前に話せる",
      body:"マッチした店長とアプリ内でメッセージ。シフトや職場の雰囲気を、応募の前に気軽に聞けます。働き始めた後は、コンディションを記録して自分の状態も見えます。" },
  ];

  const last = step === slides.length - 1;
  const s = slides[step];

  return (
    <div style={{ minHeight:"100vh", background:T.bg, display:"flex", flexDirection:"column" }}>
      {/* 見返しモードのときだけ上部に戻るバー */}
      {mode==="page" && (
        <div style={{ padding:"14px 16px", display:"flex", alignItems:"center", gap:10,
          borderBottom:`1px solid ${T.border}`, background:"#fff" }}>
          <button onClick={()=>nav(isManager?"dashboard":"mypage")} style={{ background:"none", border:"none", cursor:"pointer", padding:4 }}>
            <ChevronLeft size={22} color={T.sub}/>
          </button>
          <span style={{ fontSize:16, fontWeight:800, color:T.text }}>使い方・このアプリについて</span>
        </div>
      )}

      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center",
        alignItems:"center", padding:"32px 28px", textAlign:"center" }}>
        <div style={{ fontSize:72, marginBottom:20 }}>{s.emoji}</div>
        <div style={{ fontSize:13, fontWeight:800, color:T.primary, marginBottom:8 }}>{s.lead}</div>
        <div style={{ fontSize:22, fontWeight:900, color:T.text, marginBottom:16 }}>{s.title}</div>
        <div style={{ fontSize:14, color:T.sub, lineHeight:1.8, maxWidth:340 }}>{s.body}</div>
      </div>

      {/* ドット */}
      <div style={{ display:"flex", justifyContent:"center", gap:7, marginBottom:20 }}>
        {slides.map((_,i)=>(
          <div key={i} style={{ width:i===step?22:7, height:7, borderRadius:4,
            background:i===step?T.primary:T.border, transition:"all .2s" }}/>
        ))}
      </div>

      {/* ボタン */}
      <div style={{ padding:"0 28px 40px", display:"flex", flexDirection:"column", gap:12 }}>
        <button onClick={()=>{ if(last){ onDone(); } else { setStep(step+1); } }}
          style={{ width:"100%", padding:"15px", background:T.primary, color:"#fff", border:"none",
            borderRadius:14, fontSize:15, fontWeight:800, cursor:"pointer" }}>
          {last ? (mode==="welcome" ? "はじめる →" : "とじる") : "次へ →"}
        </button>
        {mode==="welcome" && !last && (
          <button onClick={onDone} style={{ background:"none", border:"none", cursor:"pointer",
            fontSize:13, color:T.sub, fontWeight:600 }}>スキップ</button>
        )}
        {step>0 && (
          <button onClick={()=>setStep(step-1)} style={{ background:"none", border:"none", cursor:"pointer",
            fontSize:13, color:T.sub }}>← 戻る</button>
        )}
      </div>
    </div>
  );
}
// Standalone terms page (accessed from settings/profile)
function TermsPage({ nav, back="profile" }) {
  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      <TopBar title="利用規約" onBack={()=>nav(back)}/>
      <div style={{ padding:"20px" }}>
        <div style={{ fontSize:20, fontWeight:800, color:T.text, marginBottom:4 }}>Tencho 利用規約</div>
        <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>ご利用の前にお読みください</div>
        <div style={{ background:"#fff", borderRadius:16, padding:"20px 18px", border:`1px solid ${T.border}` }}>
          <TermsBody/>
        </div>
      </div>
    </div>
  );
}

// Terms modal (shown during signup)
function TermsModal({ onClose }) {
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:600,
      background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:480,
        background:"#fff", borderTopLeftRadius:20, borderTopRightRadius:20,
        maxHeight:"85vh", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`,
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:16, fontWeight:700, color:T.text }}>利用規約</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", padding:0 }}>
            <X size={22} color={T.sub}/>
          </button>
        </div>
        <div style={{ padding:"20px", overflowY:"auto" }}>
          <TermsBody/>
        </div>
      </div>
    </div>
  );
}

// ── Privacy Policy ──────────────────────────────────────────────────────────
const PRIVACY_SECTIONS = [
  { h:"1. 取得する情報", body:[
    "本サービスは、サービス提供のために次の情報を取得します。",
    "・アカウント情報：メールアドレス、パスワード",
    "・プロフィール情報：氏名、大学・学部・学年、自己紹介、希望条件、自己PR",
    "・診断情報：タイプ診断への回答および算出された傾向",
    "・活動情報：LIKE・マッチの履歴、店長とのメッセージ、コンディション記録、クチコミ",
  ]},
  { h:"2. 利用目的", body:[
    "取得した情報は、次の目的で利用します。",
    "・求職者と店長のマッチングの提供および仲介",
    "・タイプ診断および相性スコアの算出",
    "・就業後の定着支援（コンディションの把握と必要な働きかけ）",
    "・本サービスの改善、不正利用の防止",
  ]},
  { h:"3. 第三者提供", body:[
    "運営者は、法令に基づく場合を除き、利用者の同意なく個人情報を第三者に提供しません。",
    "ただし、本サービスの性質上、プロフィールとして登録された情報およびクチコミは、他の利用者に表示されます。クチコミは投稿者の実名を伏せて表示されます。",
  ]},
  { h:"4. 情報の管理", body:[
    "運営者は、取得した情報の漏えい・滅失・毀損を防ぐため、合理的な安全管理措置を講じます。",
    "試験運用（PoC）段階では、一部の情報が利用者の端末内に保存される簡易な方式が用いられることがあります。実サービス化にあたっては、サーバー側での適切な管理に移行します。",
  ]},
  { h:"5. 利用者の権利", body:[
    "利用者は、自己の個人情報について、開示・訂正・削除を求めることができます。プロフィール情報は本サービス上でいつでも編集できます。",
    "アカウントの削除を希望する場合は、運営者までお問い合わせください。",
  ]},
  { h:"6. お問い合わせ", body:[
    "本ポリシーに関するお問い合わせは、本サービス内のお問い合わせ窓口よりご連絡ください。",
  ]},
];

function PrivacyBody() {
  return (
    <div>
      <div style={{ fontSize:11, color:T.sub, marginBottom:20 }}>最終更新：{TERMS_UPDATED}</div>
      {PRIVACY_SECTIONS.map((s,i)=>(
        <div key={i} style={{ marginBottom:22 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:8 }}>{s.h}</div>
          {s.body.map((p,j)=>(
            <p key={j} style={{ fontSize:12.5, color:"#444", lineHeight:1.75, margin:"0 0 6px" }}>{p}</p>
          ))}
        </div>
      ))}
      <div style={{ marginTop:8, padding:"14px 16px", background:"#F7F7F7", borderRadius:12,
        fontSize:11, color:T.sub, lineHeight:1.7 }}>
        本ポリシーはデモ用に作成された参考文書です。実サービス化にあたっては、個人情報保護法等に準拠した正式なプライバシーポリシーに置き換えられます。
      </div>
    </div>
  );
}

function PrivacyPage({ nav, back="profile" }) {
  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      <TopBar title="プライバシーポリシー" onBack={()=>nav(back)}/>
      <div style={{ padding:"20px" }}>
        <div style={{ fontSize:20, fontWeight:800, color:T.text, marginBottom:4 }}>プライバシーポリシー</div>
        <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>個人情報の取扱いについて</div>
        <div style={{ background:"#fff", borderRadius:16, padding:"20px 18px", border:`1px solid ${T.border}` }}>
          <PrivacyBody/>
        </div>
      </div>
    </div>
  );
}

// ── Contact / Inquiry page ──────────────────────────────────────────────────
function ContactPage({ nav, back="profile" }) {
  const CATEGORIES = ["使い方について","不具合の報告","アカウントについて","マッチング・店舗について","利用制限（BAN）に関する異議","その他"];
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(()=>{ (async()=>{
    const e = await stGet("seeker_email") || await stGet("session_email");
    if(e) setEmail(e);
  })(); },[]);

  async function submit() {
    // Supabaseのinquiriesテーブルに保存
    try {
      const me = await getCurrentUser();
      await addInquiry(me ? me.user.id : null, category, message.trim(), email);
    } catch(e) { console.log("addInquiry:", e.message); }
    setSent(true);
  }

  if (sent) return (
    <div style={{ background:T.bg, minHeight:"100vh" }}>
      <TopBar title="お問い合わせ" onBack={()=>nav(back)}/>
      <div style={{ padding:"48px 32px", textAlign:"center" }}>
        <div style={{ fontSize:52, marginBottom:16 }}>📨</div>
        <div style={{ fontSize:18, fontWeight:800, color:T.text, marginBottom:10 }}>送信しました</div>
        <div style={{ fontSize:13, color:T.sub, lineHeight:1.7, marginBottom:24 }}>
          お問い合わせありがとうございます。<br/>運営が内容を確認し、必要に応じてご登録のメールアドレスにご連絡します。
        </div>
        <Btn label="戻る" onClick={()=>nav(back)} variant="primary"/>
      </div>
    </div>
  );

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      <TopBar title="お問い合わせ" onBack={()=>nav(back)}/>
      <div style={{ padding:"20px" }}>
        <div style={{ fontSize:20, fontWeight:800, color:T.text, marginBottom:4 }}>お問い合わせ</div>
        <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>
          ご質問・ご要望・不具合の報告などをお送りください
        </div>
        <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", border:`1px solid ${T.border}` }}>
          <SelectField label="お問い合わせ種別" value={category} onChange={setCategory} options={CATEGORIES} required/>
          <Field label="返信先メールアドレス" value={email} onChange={setEmail} type="email" placeholder="you@example.com"/>
          <Textarea label="内容" value={message} onChange={setMessage}
            placeholder="お問い合わせ内容をご記入ください。" maxLen={500} required/>
        </div>
        <div style={{ marginTop:16 }}>
          <Btn label="送信する" onClick={submit} full disabled={!category || !message.trim()}/>
        </div>
        <div style={{ fontSize:10, color:T.sub, textAlign:"center", marginTop:12, lineHeight:1.6 }}>
          送信した内容は運営（一橋大学 福地ゼミ）に届きます。必要に応じて運営からメールでご連絡します。
        </div>
      </div>
    </div>
  );
}

// ── Notifications feed ──────────────────────────────────────────────────────
function NotificationsPage({ nav, back="search" }) {
  const [items, setItems] = useState(null);

  useEffect(()=>{ (async()=>{
    const feed = await buildNotifications();
    setItems(feed);
    await markNotificationsRead(); // opening the page clears the unread badge
  })(); },[]);

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:80 }}>
      <TopBar title="お知らせ" onBack={()=>nav(back)}/>
      <div style={{ padding:"16px 14px" }}>
        {items===null ? (
          <div style={{ padding:"40px 0", textAlign:"center", color:T.sub, fontSize:13 }}>読み込み中…</div>
        ) : items.length===0 ? (
          <div style={{ textAlign:"center", padding:"48px 20px", color:T.sub }}>
            <Bell size={36} color="#E0E0E0" style={{ marginBottom:12 }}/>
            <div style={{ fontSize:14, fontWeight:600 }}>お知らせはありません</div>
          </div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {items.map((n,i)=>(
              <button key={n.id||i} onClick={()=>n.action && nav(n.action)} style={{
                display:"flex", gap:12, textAlign:"left", width:"100%",
                background:"#fff", border:`1px solid ${T.border}`, borderRadius:14,
                padding:"14px", cursor:n.action?"pointer":"default" }}>
                <div style={{ width:40, height:40, borderRadius:"50%", flexShrink:0,
                  background: n.type==="match"?`${T.primary}12`:n.type==="reminder"?"#FFF4E5":"#F2F2F7",
                  display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>{n.icon}</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{n.title}</div>
                  <div style={{ fontSize:12, color:T.sub, marginTop:2, lineHeight:1.5 }}>{n.body}</div>
                  <div style={{ fontSize:10, color:T.sub, marginTop:5 }}>
                    {new Date(n.at).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})}
                  </div>
                </div>
                {n.action && <ChevronRight size={18} color={T.sub} style={{ flexShrink:0, alignSelf:"center" }}/>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ══ LOGIN PAGE ═══════════════════════════════════════════════════════════════
function LoginPage({ onLogin }) {
  const [role, setRole] = useState(null);        // null | "seeker" | "manager"
  const [view, setView] = useState("login");     // "login" | "signup" | "reset" | "verify"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentCode, setSentCode] = useState("");
  const [verifyInput, setVerifyInput] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminErr, setAdminErr] = useState("");
  const [agree, setAgree] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const roleMeta = {
    seeker: { label:"求職者", sub:"バイトを探したい", icon:"🙋", color:T.primary },
    manager:{ label:"店長",   sub:"スタッフを募集したい", icon:"🏪", color:"#1D4ED8" },
  };

  function resetForm() { setEmail(""); setPassword(""); setPassword2(""); setError(""); setInfo(""); }

  async function handleResetSubmit() {
    setError(""); setInfo(""); setBusy(true);
    const emErr = validateEmail(email);
    if (emErr) { setError(emErr); setBusy(false); return; }
    const creds = await getCredentials();
    const rec = creds[email.toLowerCase()];
    if (!rec) { setError("このメールアドレスは登録されていません"); setBusy(false); return; }
    const pwErr = validatePassword(password);
    if (pwErr) { setError(pwErr); setBusy(false); return; }
    if (password !== password2) { setError("確認用パスワードが一致しません"); setBusy(false); return; }
    await setCredentialPassword(email, password);
    setBusy(false);
    setInfo("パスワードを再設定しました。新しいパスワードでログインしてください。");
    setPassword(""); setPassword2("");
    setView("login");
  }

  async function handleLoginSubmit() {
    setError(""); setBusy(true);
    const emErr = validateEmail(email);
    if (emErr) { setError(emErr); setBusy(false); return; }
    if (!password) { setError("パスワードを入力してください"); setBusy(false); return; }
    try {
      await signIn(email, password);
      const res = await getCurrentUser();
      setBusy(false);
      onLogin(res.profile.role, email);
    } catch (e) {
      setBusy(false);
      const msg = String(e.message || e);
      if (msg.includes("Invalid login credentials")) setError("メールアドレスまたはパスワードが違います");
      else if (msg.includes("Email not confirmed")) setError("メールの確認が完了していません");
      else setError("ログインに失敗しました：" + msg);
    }
  }

  async function handleSignupSubmit() {
    setError(""); setBusy(true);
    const emErr = validateEmail(email);
    if (emErr) { setError(emErr); setBusy(false); return; }
    const pwErr = validatePassword(password);
    if (pwErr) { setError(pwErr); setBusy(false); return; }
    if (password !== password2) { setError("確認用パスワードが一致しません"); setBusy(false); return; }
    if (!agree) { setError("利用規約への同意が必要です"); setBusy(false); return; }
    try {
      await signUp(email, password, role);
      setBusy(false);
      onLogin(role, email, true); // 登録成功 → そのままプロフィール設定へ
    } catch (e) {
      const msg = String(e.message || e);
      if (msg.includes("already registered")) setError("このメールアドレスは既に登録されています");
      else setError("登録に失敗しました：" + msg);
      setBusy(false);
    }
  }

  async function submitAdmin() {
    setAdminErr("");
    try {
      await signIn(adminEmail, adminPass);
      const res = await getCurrentUser();
      if (res && res.profile && res.profile.role === "admin") {
        onLogin("admin", adminEmail);
      } else {
        await signOut();
        setAdminErr("このアカウントには管理者権限がありません");
      }
    } catch (e) {
      setAdminErr("メールアドレスまたはパスワードが違います");
    }
  }

  // ── Email verification screen ──
  if (role && view==="verify") {
    const meta = roleMeta[role];
    return (
      <div style={{ minHeight:"100vh", background:"#fff", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"20px" }}>
          <button onClick={()=>{ setView("signup"); setError(""); }} style={{ background:"none", border:"none",
            cursor:"pointer", display:"flex", alignItems:"center", gap:4, color:T.sub, padding:0, fontSize:14 }}>
            <ChevronLeft size={20}/> 戻る
          </button>
        </div>
        <div style={{ flex:1, padding:"12px 28px 28px", display:"flex", flexDirection:"column" }}>
          <div style={{ fontSize:44, marginBottom:16 }}>📧</div>
          <div style={{ fontSize:24, fontWeight:800, color:T.text, marginBottom:6 }}>
            メールアドレスの確認
          </div>
          <div style={{ fontSize:13, color:T.sub, marginBottom:20, lineHeight:1.6 }}>
            <span style={{ fontWeight:600, color:T.text }}>{email}</span> 宛に確認コードを送信しました。メールに記載された6桁のコードを入力してください。
          </div>

          {/* Demo email preview */}
          <div style={{ background:"#FFF8E6", border:"1px solid #F5D678", borderRadius:12,
            padding:"12px 14px", marginBottom:20 }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#B45309", marginBottom:4 }}>📨 デモ：送信された確認メール</div>
            <div style={{ fontSize:12, color:T.text, lineHeight:1.6 }}>
              確認コードは <span style={{ fontFamily:"monospace", fontWeight:800, fontSize:16, color:T.primary, letterSpacing:2 }}>{sentCode}</span> です。
            </div>
            <div style={{ fontSize:10, color:T.sub, marginTop:4 }}>
              ※ 本番では実際にメールが届きます。デモのためここに表示しています。
            </div>
          </div>

          <div style={{ marginBottom:14 }}>
            <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:6 }}>
              確認コード（6桁）
            </label>
            <input type="text" inputMode="numeric" value={verifyInput}
              onChange={e=>{ setVerifyInput(e.target.value.replace(/\D/g,"").slice(0,6)); setError(""); }}
              onKeyDown={e=>{ if(e.key==="Enter") handleVerifySubmit(); }}
              placeholder="123456"
              style={{ width:"100%", boxSizing:"border-box", padding:"14px",
                border:`1.5px solid ${error?T.pass:T.border}`, borderRadius:12,
                fontSize:22, letterSpacing:8, textAlign:"center", fontWeight:700,
                outline:"none", fontFamily:"monospace", color:T.text }}/>
          </div>

          {error && (
            <div style={{ background:`${T.pass}0F`, border:`1px solid ${T.pass}33`, borderRadius:10,
              padding:"10px 12px", marginBottom:14, fontSize:12, color:T.pass }}>{error}</div>
          )}
          {info && (
            <div style={{ background:`${T.like}0F`, border:`1px solid ${T.like}33`, borderRadius:10,
              padding:"10px 12px", marginBottom:14, fontSize:12, color:T.like }}>{info}</div>
          )}

          <button onClick={handleVerifySubmit} disabled={busy||verifyInput.length!==6} style={{
            width:"100%", padding:"15px", background:meta.color, color:"#fff",
            border:"none", borderRadius:12, fontSize:15, fontWeight:700,
            cursor:(busy||verifyInput.length!==6)?"not-allowed":"pointer",
            opacity:(busy||verifyInput.length!==6)?0.5:1 }}>
            確認して登録を完了する
          </button>

          <div style={{ marginTop:16, textAlign:"center" }}>
            <button onClick={resendCode} style={{ background:"none", border:"none", cursor:"pointer",
              fontSize:13, color:T.sub, textDecoration:"underline" }}>
              コードを再送する
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (role) {
    const meta = roleMeta[role];
    const isSignup = view==="signup";
    const isReset  = view==="reset";
    const showConfirm = isSignup || isReset;
    const pwLiveErr = showConfirm && password ? validatePassword(password) : null;
    const title = isSignup ? "の新規登録" : isReset ? "・パスワード再設定" : "ログイン";
    const subtitle = isSignup ? "メールアドレスとパスワードを設定してください"
      : isReset ? "登録済みのメールアドレスと新しいパスワードを入力してください"
      : `${meta.sub}方はこちら`;
    const submitLabel = isSignup ? "登録してはじめる" : isReset ? "パスワードを再設定する" : "ログイン";
    const submitFn = isSignup ? handleSignupSubmit : isReset ? handleResetSubmit : handleLoginSubmit;

    function back() {
      if (isSignup || isReset) { setView("login"); resetForm(); }
      else { setRole(null); resetForm(); }
    }

    return (
      <div style={{ minHeight:"100vh", background:"#fff", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"20px" }}>
          <button onClick={back} style={{ background:"none", border:"none", cursor:"pointer",
            display:"flex", alignItems:"center", gap:4, color:T.sub, padding:0, fontSize:14 }}>
            <ChevronLeft size={20}/> 戻る
          </button>
        </div>
        <div style={{ flex:1, padding:"12px 28px 28px", display:"flex", flexDirection:"column" }}>
          <div style={{ fontSize:44, marginBottom:16 }}>{isReset ? "🔑" : meta.icon}</div>
          <div style={{ fontSize:24, fontWeight:800, color:T.text, marginBottom:6 }}>
            {meta.label}{title}
          </div>
          <div style={{ fontSize:13, color:T.sub, marginBottom:28 }}>{subtitle}</div>

          <div style={{ marginBottom:14 }}>
            <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:6 }}>
              ログインID（メールアドレス）
            </label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)}
              placeholder="you@example.com" autoComplete="username"
              style={{ width:"100%", boxSizing:"border-box", padding:"13px 14px",
                border:`1.5px solid ${T.border}`, borderRadius:12, fontSize:15,
                outline:"none", fontFamily:"inherit", color:T.text }}/>
          </div>

          <div style={{ marginBottom:showConfirm?14:8 }}>
            <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:6 }}>
              {isReset ? "新しいパスワード" : "パスワード"}
              {showConfirm && <span style={{ fontWeight:400 }}>（英数字を含む5文字以上）</span>}
            </label>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)}
              placeholder="••••••" autoComplete={showConfirm?"new-password":"current-password"}
              onKeyDown={e=>{ if(e.key==="Enter" && !showConfirm) handleLoginSubmit(); }}
              style={{ width:"100%", boxSizing:"border-box", padding:"13px 14px",
                border:`1.5px solid ${pwLiveErr?T.pass:T.border}`, borderRadius:12, fontSize:15,
                outline:"none", fontFamily:"inherit", color:T.text }}/>
            {pwLiveErr && <div style={{ fontSize:11, color:T.pass, marginTop:5 }}>{pwLiveErr}</div>}
          </div>

          {showConfirm && (
            <div style={{ marginBottom:14 }}>
              <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:6 }}>
                パスワード（確認）
              </label>
              <input type="password" value={password2} onChange={e=>setPassword2(e.target.value)}
                placeholder="••••••" autoComplete="new-password"
                style={{ width:"100%", boxSizing:"border-box", padding:"13px 14px",
                  border:`1.5px solid ${T.border}`, borderRadius:12, fontSize:15,
                  outline:"none", fontFamily:"inherit", color:T.text }}/>
            </div>
          )}

          {error && (
            <div style={{ background:`${T.pass}0F`, border:`1px solid ${T.pass}33`, borderRadius:10,
              padding:"10px 12px", marginBottom:14, fontSize:12, color:T.pass, lineHeight:1.5 }}>
              {error}
            </div>
          )}
          {info && !isReset && (
            <div style={{ background:`${T.like}0F`, border:`1px solid ${T.like}33`, borderRadius:10,
              padding:"10px 12px", marginBottom:14, fontSize:12, color:T.like, lineHeight:1.5 }}>
              {info}
            </div>
          )}

          {/* Terms agreement (signup only) */}
          {isSignup && (
            <div onClick={()=>setAgree(a=>!a)} style={{ display:"flex", alignItems:"flex-start", gap:10,
              marginBottom:16, cursor:"pointer" }}>
              <div style={{ width:20, height:20, borderRadius:6, flexShrink:0, marginTop:1,
                border:`1.5px solid ${agree?meta.color:T.border}`, background:agree?meta.color:"#fff",
                display:"flex", alignItems:"center", justifyContent:"center" }}>
                {agree && <Check size={14} color="#fff"/>}
              </div>
              <div style={{ fontSize:12, color:T.text, lineHeight:1.6 }}>
                <span onClick={e=>{ e.stopPropagation(); setShowTerms(true); }}
                  style={{ color:meta.color, fontWeight:700, textDecoration:"underline" }}>利用規約</span>
                に同意します
              </div>
            </div>
          )}

          <button onClick={submitFn} disabled={busy || (isSignup && !agree)} style={{
            width:"100%", padding:"15px", background:meta.color, color:"#fff",
            border:"none", borderRadius:12, fontSize:15, fontWeight:700,
            cursor:(busy||(isSignup&&!agree))?"not-allowed":"pointer", opacity:(busy||(isSignup&&!agree))?0.6:1 }}>
            {submitLabel}
          </button>

          {/* Sub links */}
          {view==="login" && (
            <>
              <div style={{ marginTop:16, textAlign:"center" }}>
                <button onClick={()=>{ setView("reset"); setError(""); setInfo(""); setPassword(""); setPassword2(""); }}
                  style={{ background:"none", border:"none", cursor:"pointer",
                  fontSize:13, color:T.sub, textDecoration:"underline" }}>
                  パスワードを忘れた方はこちら
                </button>
              </div>
              <div style={{ marginTop:14, textAlign:"center", fontSize:13, color:T.sub }}>
                アカウントをお持ちでない方は{" "}
                <button onClick={()=>{ setView("signup"); resetForm(); }} style={{ background:"none", border:"none",
                  cursor:"pointer", fontSize:13, color:meta.color, fontWeight:700, padding:0 }}>パスワードを設定する</button>
              </div>
            </>
          )}
          {view==="signup" && (
            <div style={{ marginTop:18, textAlign:"center", fontSize:13, color:T.sub }}>
              アカウントをお持ちの方は{" "}
              <button onClick={()=>{ setView("login"); resetForm(); }} style={{ background:"none", border:"none",
                cursor:"pointer", fontSize:13, color:meta.color, fontWeight:700, padding:0 }}>ログイン</button>
            </div>
          )}
          {view==="reset" && (
            <div style={{ marginTop:18, textAlign:"center", fontSize:13, color:T.sub }}>
              <button onClick={()=>{ setView("login"); resetForm(); }} style={{ background:"none", border:"none",
                cursor:"pointer", fontSize:13, color:meta.color, fontWeight:700, padding:0 }}>ログイン画面に戻る</button>
            </div>
          )}

          <div style={{ marginTop:"auto", fontSize:11, color:T.sub, textAlign:"center", lineHeight:1.6, paddingTop:24 }}>
            {isReset
              ? "デモ版のため、メール送信ではなくその場で新しいパスワードを設定できます。"
              : "登録すると確認メールが届きます。メール内のリンクを開くと登録が完了します。"}
          </div>
        </div>
        {showTerms && <TermsModal onClose={()=>setShowTerms(false)}/>}
      </div>
    );
  }

  return (
    <div style={{ minHeight:"100vh", background:T.primary, display:"flex", flexDirection:"column" }}>
      {/* Brand */}
      <div style={{ paddingTop:72, paddingBottom:40, textAlign:"center" }}>
        <div style={{ fontSize:44, fontWeight:900, color:"#fff", letterSpacing:-1.5 }}>Tencho</div>
        <div style={{ fontSize:15, color:"rgba(255,255,255,0.85)", marginTop:8 }}>給与より先に、人を選ぶ。</div>
      </div>

      {/* Role cards */}
      <div style={{ flex:1, background:"#fff", borderTopLeftRadius:28, borderTopRightRadius:28,
        padding:"32px 24px", display:"flex", flexDirection:"column" }}>
        <div style={{ fontSize:15, fontWeight:700, color:T.text, marginBottom:4 }}>ようこそ</div>
        <div style={{ fontSize:13, color:T.sub, marginBottom:24 }}>どちらとして利用しますか？</div>

        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {["seeker","manager"].map(r=>{
            const meta = roleMeta[r];
            return (
              <button key={r} onClick={()=>{ setRole(r); setView("login"); resetForm(); }} style={{
                display:"flex", alignItems:"center", gap:16, textAlign:"left",
                padding:"20px", borderRadius:18, cursor:"pointer",
                border:`2px solid ${T.border}`, background:"#fff" }}>
                <div style={{ width:56, height:56, borderRadius:16, flexShrink:0,
                  background:`${meta.color}12`, display:"flex", alignItems:"center",
                  justifyContent:"center", fontSize:28 }}>{meta.icon}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:16, fontWeight:700, color:T.text }}>{meta.label}</div>
                  <div style={{ fontSize:12, color:T.sub, marginTop:2 }}>{meta.sub}</div>
                </div>
                <ArrowRight size={20} color={T.sub}/>
              </button>
            );
          })}
        </div>

        <div style={{ marginTop:"auto", textAlign:"center", paddingTop:32 }}>
          <div style={{ fontSize:11, color:T.sub, marginBottom:10 }}>
            一橋大生 × 国立・国分寺エリア PoC
          </div>
          <button onClick={()=>{ setAdminOpen(true); setAdminPass(""); setAdminErr(""); }}
            style={{ background:"none", border:"none",
            cursor:"pointer", fontSize:11, color:T.sub, textDecoration:"underline", opacity:0.7 }}>
            運営管理者としてログイン
          </button>
        </div>
      </div>

      {/* Admin passcode popup */}
      {adminOpen && (
        <div onClick={()=>setAdminOpen(false)} style={{ position:"fixed", inset:0, zIndex:500,
          background:"rgba(0,0,0,0.55)", display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:340,
            background:"#fff", borderRadius:20, padding:"24px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
              <span style={{ fontSize:20 }}>🔒</span>
              <span style={{ fontSize:17, fontWeight:800, color:T.text }}>運営管理者ログイン</span>
            </div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:18 }}>
              管理者パスコードを入力してください
            </div>
            <input type="email" value={adminEmail} autoFocus
              onChange={e=>{ setAdminEmail(e.target.value); setAdminErr(""); }}
              placeholder="管理者メールアドレス"
              style={{ width:"100%", boxSizing:"border-box", padding:"13px 14px",
                border:`1.5px solid ${T.border}`, borderRadius:12, fontSize:15,
                outline:"none", fontFamily:"inherit", color:T.text, marginBottom:12 }}/>
            <input type="password" value={adminPass} 
              onChange={e=>{ setAdminPass(e.target.value); setAdminErr(""); }}
              onKeyDown={e=>{ if(e.key==="Enter") submitAdmin(); }}
              placeholder="パスコード"
              style={{ width:"100%", boxSizing:"border-box", padding:"13px 14px",
                border:`1.5px solid ${adminErr?T.pass:T.border}`, borderRadius:12, fontSize:15,
                outline:"none", fontFamily:"inherit", color:T.text, marginBottom:adminErr?6:16 }}/>
            {adminErr && <div style={{ fontSize:12, color:T.pass, marginBottom:14 }}>{adminErr}</div>}
            <button onClick={submitAdmin} style={{ width:"100%", padding:"14px",
              background:"#1C1C1E", color:"#fff", border:"none", borderRadius:12,
              fontSize:14, fontWeight:700, cursor:"pointer" }}>
              ログイン
            </button>
            <div style={{ textAlign:"center", marginTop:10 }}>
              <button onClick={()=>setAdminOpen(false)} style={{ background:"none", border:"none",
                cursor:"pointer", fontSize:12, color:T.sub }}>キャンセル</button>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}

// ══ HOME PAGE ════════════════════════════════════════════════════════════════
function HomePage({ nav }) {
  return (
    <div style={{ minHeight:"100vh", background:"#fff", display:"flex", flexDirection:"column" }}>
      {/* Hero */}
      <div style={{ background:T.primary, padding:"60px 32px 48px", textAlign:"center" }}>
        <div style={{ fontSize:36, fontWeight:900, color:"#fff", letterSpacing:-1, marginBottom:8 }}>Tencho</div>
        <div style={{ fontSize:16, color:"rgba(255,255,255,0.85)", marginBottom:4 }}>給与より先に、人を選ぶ。</div>
        <div style={{ fontSize:13, color:"rgba(255,255,255,0.65)" }}>一橋大生 × 国立・国分寺エリア</div>
      </div>

      {/* Two CTAs */}
      <div style={{ padding:"32px 24px", display:"flex", flexDirection:"column", gap:14 }}>
        <button onClick={()=>nav("search")} style={{
          background:T.primary, color:"#fff", border:"none", borderRadius:16,
          padding:"20px 24px", cursor:"pointer", textAlign:"left",
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:13, color:"rgba(255,255,255,0.75)", marginBottom:4 }}>バイトを探したい</div>
            <div style={{ fontSize:17, fontWeight:700 }}>店長を探す</div>
          </div>
          <Search size={28} color="rgba(255,255,255,0.9)"/>
        </button>

        <button onClick={()=>nav("manager")} style={{
          background:"#F2F2F7", color:T.text, border:"none", borderRadius:16,
          padding:"20px 24px", cursor:"pointer", textAlign:"left",
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:13, color:T.sub, marginBottom:4 }}>募集したい店長の方へ</div>
            <div style={{ fontSize:17, fontWeight:700 }}>プロフィールを作る</div>
          </div>
          <Building2 size={28} color={T.sub}/>
        </button>
      </div>

      {/* How it works */}
      <div style={{ padding:"8px 24px 120px" }}>
        <div style={{ fontSize:13, fontWeight:700, color:T.sub, marginBottom:16, letterSpacing:0.5 }}>HOW IT WORKS</div>
        {[
          { step:"01", title:"店長を診断", body:"MBTIインスパイアの4軸診断で店長の人格を数値化。自己申告＋既存スタッフの他者評価で精度を上げる。" },
          { step:"02", title:"スワイプで直感マッチング", body:"店長のプロフィールカードを左右にスワイプしてLIKE/PASS。あなたの軸との相性スコアが出る。" },
          { step:"03", title:"マッチング後も定着支援", body:"隔週のコンディションチェックで満足度を追跡。スコアが下がったら介入して、プラットフォーム内で異動を提案。" },
        ].map(s=>(
          <div key={s.step} style={{ display:"flex", gap:16, marginBottom:20 }}>
            <span style={{ fontSize:22, fontWeight:900, color:T.primary, fontFamily:"monospace", flexShrink:0 }}>{s.step}</span>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:3 }}>{s.title}</div>
              <div style={{ fontSize:12, color:T.sub, lineHeight:1.6 }}>{s.body}</div>
            </div>
          </div>
        ))}

        <div style={{ marginTop:24, display:"flex", gap:10 }}>
          <button onClick={()=>nav("search")} style={{
            flex:1, padding:"13px", background:T.primary, color:"#fff",
            border:"none", borderRadius:12, fontSize:14, fontWeight:700, cursor:"pointer" }}>
            まず探してみる
          </button>
          <button onClick={()=>nav("manager")} style={{
            flex:1, padding:"13px", background:"#F2F2F7", color:T.text,
            border:"none", borderRadius:12, fontSize:14, fontWeight:700, cursor:"pointer" }}>
            店長として登録
          </button>
        </div>
        <button onClick={()=>nav("dashboard")} style={{ marginTop:10, width:"100%",
          padding:"12px", background:"none", color:T.sub, border:`1px solid ${T.border}`,
          borderRadius:12, fontSize:13, fontWeight:600, cursor:"pointer" }}>
          店長ダッシュボードを見る（デモ）
        </button>
      </div>
    </div>
  );
}

// ══ MANAGER INPUT PAGE ═══════════════════════════════════════════════════════
function ManagerPage({ nav }) {
  const [step, setStep] = useState(1);
  const [basic, setBasic] = useState({ name:"", age:"", shop:"", genre:"", area:"", years:"", staffCount:"", pay:"" });
  const [answers, setAnswers] = useState([]);
  const [qIdx, setQIdx] = useState(0);
  const [typeResult, setTypeResult] = useState(null);
  const [profile, setProfile] = useState({ catchphrase:"", habit:"", avoid:"", staffA:"", staffB:"", staffC:"", retention:"", recruiting:true, recruitRolesText:"" });
  const [photos, setPhotos] = useState({ photoUrl:"", storePhotoUrl:"" });
  const [done, setDone] = useState(false);

  const setB = (k,v) => setBasic(b=>({...b,[k]:v}));
  const setP = (k,v) => setProfile(p=>({...p,[k]:v}));

  const canStep1 = basic.name && basic.shop && basic.genre && basic.area && basic.pay;

  function handleAnswer(ans) {
    const next = [...answers];
    next[qIdx] = ans;
    setAnswers(next);
    if (qIdx < 7) { setQIdx(qIdx+1); }
    else {
      const result = calcType(next);
      setTypeResult(result);
      setTimeout(()=>setStep(3), 400);
    }
  }

  async function handleSubmit() {
    const { code, values } = typeResult;
    const ct = COACH[code] || {};
    const newManager = {
      id: `m_${Date.now()}`,
      name: basic.name,
      age: parseInt(basic.age)||30,
      shop: basic.shop,
      genre: basic.genre,
      area: basic.area,
      years: parseInt(basic.years)||1,
      staffCount: parseInt(basic.staffCount)||5,
      pay: parseInt(basic.pay)||1000,
      retention: parseInt(profile.retention)||70,
      rating: 0, reviews: 0,
      catchphrase: profile.catchphrase,
      habit: profile.habit,
      avoid: profile.avoid,
      teamComments: [profile.staffA, profile.staffB, profile.staffC].filter(Boolean),
      mbti: { code, values, coachType: ct.name, coachDesc: ct.desc },
      photoUrl: photos.photoUrl||"", storePhotoUrl: photos.storePhotoUrl||"",
      recruiting: profile.recruiting,
      recruitRoles: profile.recruitRolesText.split(/[、,\s]+/).map(x=>x.trim()).filter(Boolean),
      bg: "#F2F2F7", ac: T.primary, initials: basic.name.slice(0,2),
    };
    const me = await getCurrentUser();
    await saveManager(me.user.id, newManager);
    setDone(true);
  }

  if (done) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center",
      justifyContent:"center", padding:32, gap:16 }}>
      <div style={{ fontSize:56 }}>🎉</div>
      <div style={{ fontSize:20, fontWeight:700, color:T.text }}>登録完了！</div>
      <div style={{ fontSize:13, color:T.sub, textAlign:"center", lineHeight:1.6 }}>
        プロフィールが公開されました。<br/>一橋大生からのLIKEをお待ちください。
      </div>
      <div style={{ marginTop:8, display:"flex", flexDirection:"column", gap:10, alignItems:"center" }}>
        <Btn label="ダッシュボードを見る →" onClick={()=>nav("dashboard")} variant="primary"/>
        <div style={{ display:"flex", gap:10 }}>
          <Btn label="ログアウト" onClick={()=>nav("__logout")} variant="ghost"/>
          <Btn label="もう一件登録" onClick={()=>{ setStep(1); setBasic({name:"",age:"",shop:"",genre:"",area:"",years:"",staffCount:"",pay:""}); setAnswers([]); setQIdx(0); setTypeResult(null); setProfile({catchphrase:"",habit:"",avoid:"",staffA:"",staffB:"",staffC:"",retention:""}); setDone(false); }} variant="ghost"/>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:T.bg, paddingBottom:40 }}>
      <TopBar title="店長プロフィール登録" onBack={step>1 ? ()=>setStep(step-1) : ()=>nav("dashboard")}/>

      {/* Progress bar */}
      <div style={{ background:"#fff", padding:"12px 20px", borderBottom:`1px solid ${T.border}` }}>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
          {["基本情報","タイプ診断","職場の様子","確認"].map((label,i)=>(
            <div key={i} style={{ fontSize:10, color:step===i+1?T.primary:i+1<step?T.like:T.sub, fontWeight:step===i+1?700:400 }}>{label}</div>
          ))}
        </div>
        <div style={{ height:3, background:"#F0F0F0", borderRadius:2 }}>
          <div style={{ height:"100%", borderRadius:2, background:T.primary, width:`${((step-1)/3)*100}%`, transition:"width 0.3s" }}/>
        </div>
      </div>

      <div style={{ padding:"20px 20px 0" }}>
        {/* ── STEP 1: Basic info ── */}
        {step===1 && (
          <div>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>基本情報</div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>店舗と勤務条件を入力してください</div>
            <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              <Field label="お名前" value={basic.name} onChange={v=>setB("name",v)} placeholder="田中 美咲" required/>
              <Field label="年齢" value={basic.age} onChange={v=>setB("age",v)} type="number" placeholder="28" required/>
              <Field label="店舗名" value={basic.shop} onChange={v=>setB("shop",v)} placeholder="スターバックス 国立店" required/>
              <SelectField label="業種" value={basic.genre} onChange={v=>setB("genre",v)} options={GENRES} required/>
              <SelectField label="エリア" value={basic.area} onChange={v=>setB("area",v)} options={AREAS} required/>
              <Field label="勤続年数" value={basic.years} onChange={v=>setB("years",v)} type="number" placeholder="3" hint="年"/>
              <Field label="在籍バイト人数" value={basic.staffCount} onChange={v=>setB("staffCount",v)} type="number" placeholder="8" hint="人"/>
              <Field label="時給" value={basic.pay} onChange={v=>setB("pay",v)} type="number" placeholder="1200" required hint="円"/>
            </div>
            <Btn label="次へ：タイプ診断 →" onClick={()=>setStep(2)} full disabled={!canStep1}/>
          </div>
        )}

        {/* ── STEP 2: Quiz ── */}
        {step===2 && (
          <div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
              <div style={{ fontSize:18, fontWeight:700, color:T.text }}>タイプ診断</div>
              <span style={{ fontSize:12, color:T.sub }}>{qIdx+1} / 8</span>
            </div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>直感で選んでください</div>

            {/* Progress dots */}
            <div style={{ display:"flex", gap:4, marginBottom:20 }}>
              {MGR_QUIZ.map((_,i)=>(
                <div key={i} style={{ flex:1, height:4, borderRadius:2,
                  background:i<answers.length?T.like:i===qIdx?T.primary:"#E0E0E0", transition:"all 0.3s" }}/>
              ))}
            </div>

            <div style={{ background:"#fff", borderRadius:16, padding:"24px 20px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              {/* Axis label */}
              <div style={{ fontSize:11, fontWeight:600, color:T.primary, marginBottom:10 }}>
                {AXES[MGR_QUIZ[qIdx].axis].label}
              </div>
              <div style={{ fontSize:15, fontWeight:600, color:T.text, lineHeight:1.5, marginBottom:24 }}>
                {MGR_QUIZ[qIdx].q}
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {["a","b"].map(side=>(
                  <button key={side} onClick={()=>handleAnswer(side.toUpperCase())} style={{
                    background: answers[qIdx]===side.toUpperCase() ? `${T.primary}15` : "#F7F7F7",
                    border: answers[qIdx]===side.toUpperCase() ? `2px solid ${T.primary}` : `1.5px solid ${T.border}`,
                    borderRadius:12, padding:"14px 16px", cursor:"pointer", textAlign:"left",
                    display:"flex", alignItems:"flex-start", gap:10 }}>
                    <span style={{ fontSize:11, fontWeight:800, color:T.primary, flexShrink:0,
                      width:20, height:20, borderRadius:"50%", background:`${T.primary}15`,
                      display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {side.toUpperCase()}
                    </span>
                    <span style={{ fontSize:13, color:T.text, lineHeight:1.55 }}>{MGR_QUIZ[qIdx][side]}</span>
                  </button>
                ))}
              </div>
            </div>

            {qIdx > 0 && (
              <button onClick={()=>{ setQIdx(qIdx-1); setAnswers(answers.slice(0,-1)); }}
                style={{ background:"none", border:"none", cursor:"pointer", fontSize:13, color:T.sub, padding:0 }}>
                ← 前の質問に戻る
              </button>
            )}
          </div>
        )}

        {/* ── STEP 3: Profile details ── */}
        {step===3 && typeResult && (
          <div>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>職場の様子</div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:16 }}>あなたの診断結果と職場の雰囲気を教えてください</div>

            {/* Type result */}
            <TypeCard code={typeResult.code} values={typeResult.values} ac={T.primary} bg="#FFF0EE"/>
            <div style={{ height:16 }}/>

            {/* Photos */}
            <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              <div style={{ fontSize:13, fontWeight:700, color:T.text, marginBottom:14 }}>写真</div>
              <PhotoUpload label="あなたの顔写真" hint="任意" aspect="1"
                value={photos.photoUrl} onChange={v=>setPhotos(p=>({...p,photoUrl:v}))}/>
              <PhotoUpload label="店内の写真" hint="任意" aspect="16/10"
                value={photos.storePhotoUrl} onChange={v=>setPhotos(p=>({...p,storePhotoUrl:v}))}/>
              <div style={{ fontSize:11, color:T.sub, lineHeight:1.5 }}>
                写真があると求職者にあなたの人柄と職場の雰囲気が伝わりやすくなります。
              </div>
            </div>

            <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              <Textarea label="一言キャッチフレーズ" value={profile.catchphrase} onChange={v=>setP("catchphrase",v)}
                placeholder="失敗しても大丈夫！一緒に成長しよう" maxLen={50} required/>
              <Field label="口癖" value={profile.habit} onChange={v=>setP("habit",v)} placeholder="「どんまい、次いこ！」"/>
              <Field label="地雷ワード（バイトに気をつけてほしいこと）" value={profile.avoid} onChange={v=>setP("avoid",v)} placeholder="「報連相なしの行動」"/>
              <div style={{ marginBottom:16 }}>
                <label style={{ fontSize:12, fontWeight:600, color:T.sub, display:"block", marginBottom:8 }}>スタッフからのひとこと（最大3件）</label>
                {["staffA","staffB","staffC"].map((k,i)=>(
                  <input key={k} value={profile[k]} onChange={e=>setP(k,e.target.value)}
                    placeholder={`スタッフ${i+1}のコメント（例：雰囲気いい！）`}
                    style={{ width:"100%", boxSizing:"border-box", padding:"10px 13px", marginBottom:8,
                      border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13, color:T.text,
                      background:"#fff", outline:"none", fontFamily:"inherit" }}/>
                ))}
              </div>
              <Field label="3ヶ月継続率" value={profile.retention} onChange={v=>setP("retention",v)} type="number" placeholder="75" hint="%"/>
            </div>

            {/* Recruiting status & roles */}
            <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:700, color:T.text }}>募集ステータス</div>
                  <div style={{ fontSize:11, color:T.sub, marginTop:2 }}>
                    {profile.recruiting ? "現在スタッフを募集中" : "現在は募集していません"}
                  </div>
                </div>
                <button onClick={()=>setP("recruiting", !profile.recruiting)} style={{
                  width:52, height:30, borderRadius:15, border:"none", cursor:"pointer",
                  background: profile.recruiting?T.like:"#D0D0D0", position:"relative", flexShrink:0,
                  transition:"background 0.2s" }}>
                  <div style={{ width:24, height:24, borderRadius:"50%", background:"#fff",
                    position:"absolute", top:3, left:profile.recruiting?25:3, transition:"left 0.2s",
                    boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
                </button>
              </div>
              <Field label="募集職種（読点や空白で区切って複数入力）" value={profile.recruitRolesText}
                onChange={v=>setP("recruitRolesText",v)} placeholder="ホール、レジ、ドリンク作り"/>
            </div>

            <Btn label="確認画面へ →" onClick={()=>setStep(4)} full disabled={!profile.catchphrase}/>
          </div>
        )}

        {/* ── STEP 4: Preview ── */}
        {step===4 && typeResult && (
          <div>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>確認</div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:16 }}>登録前に内容を確認してください</div>

            <div style={{ background:"#fff", borderRadius:16, border:`1px solid ${T.border}`, overflow:"hidden", marginBottom:16 }}>
              {/* Header */}
              <div style={{ background:T.primary, padding:"24px 20px", display:"flex", alignItems:"center", gap:16 }}>
                <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(255,255,255,0.25)",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:22, fontWeight:700, color:"#fff" }}>
                  {basic.name.slice(0,2)}
                </div>
                <div>
                  <div style={{ fontSize:18, fontWeight:700, color:"#fff" }}>{basic.name}</div>
                  <div style={{ fontSize:12, color:"rgba(255,255,255,0.8)" }}>{basic.shop}</div>
                  <div style={{ fontSize:11, color:"rgba(255,255,255,0.65)", marginTop:2 }}>
                    {basic.genre}｜{basic.area}｜時給¥{basic.pay}
                  </div>
                </div>
              </div>

              <div style={{ padding:"16px 20px" }}>
                {/* Coach type */}
                <TypeCard code={typeResult.code} values={typeResult.values} ac={T.primary} bg="#FFF0EE"/>
                <div style={{ height:16 }}/>

                {/* Catchphrase */}
                <div style={{ background:"#F7F7F7", borderRadius:10, padding:"10px 12px", marginBottom:12,
                  fontSize:13, color:T.text, fontStyle:"italic", lineHeight:1.55 }}>
                  「{profile.catchphrase}」
                </div>

                {/* Details */}
                {[
                  ["口癖", profile.habit],
                  ["地雷ワード", profile.avoid],
                ].filter(([,v])=>v).map(([label, val])=>(
                  <div key={label} style={{ display:"flex", gap:8, marginBottom:8 }}>
                    <span style={{ fontSize:11, fontWeight:600, color:T.sub, width:80, flexShrink:0 }}>{label}</span>
                    <span style={{ fontSize:12, color:T.text }}>{val}</span>
                  </div>
                ))}

                {/* Staff comments */}
                {[profile.staffA, profile.staffB, profile.staffC].filter(Boolean).length > 0 && (
                  <div style={{ marginTop:8 }}>
                    <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:6 }}>スタッフの声</div>
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                      {[profile.staffA, profile.staffB, profile.staffC].filter(Boolean).map((c,i)=>(
                        <span key={i} style={{ background:"#F2F2F7", fontSize:11, padding:"4px 10px", borderRadius:20 }}>{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stats */}
                <div style={{ display:"flex", marginTop:16, paddingTop:12, borderTop:`1px solid ${T.border}` }}>
                  {[
                    [`¥${basic.pay}`, "時給"],
                    [`${profile.retention||"-"}%`, "3ヶ月継続"],
                    [basic.staffCount||"-", "在籍人数"],
                  ].map(([v,l],i)=>(
                    <div key={l} style={{ flex:1, textAlign:"center", borderLeft:i>0?`1px solid ${T.border}`:"none" }}>
                      <div style={{ fontSize:14, fontWeight:700, color:T.text }}>{v}</div>
                      <div style={{ fontSize:10, color:T.sub }}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Btn label="この内容で登録する" onClick={handleSubmit} full/>
            <div style={{ marginTop:10, textAlign:"center" }}>
              <button onClick={()=>setStep(3)} style={{ background:"none", border:"none",
                cursor:"pointer", fontSize:13, color:T.sub }}>← 修正する</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ══ SEARCH PAGE (求職者) ══════════════════════════════════════════════════════
function SearchPage({ nav }) {
  const [mode, setMode] = useState("swipe");
  const [seekerType, setSeekerType] = useState(null);
  const [allManagers, setAllManagers] = useState(SAMPLE);
  const [likes, setLikes] = useState([]);
  const [filterGenre, setFilterGenre] = useState("すべて");
  const [filterArea, setFilterArea] = useState("すべて");
  const [sort, setSort] = useState("compat");
  const [search, setSearch] = useState("");
  const [cardIdx, setCardIdx] = useState(0);
  const [cardPage, setCardPage] = useState(0); // page within the current card
  const [drag, setDrag] = useState({x:0,y:0});
  const [exiting, setExiting] = useState(false);
  const [exitDir, setExitDir] = useState(null);
  const [sentLike, setSentLike] = useState(null); // shows a brief "LIKE送信" toast
  const [profileReady, setProfileReady] = useState(null); // null=loading, true/false
  const [isBanned, setIsBanned] = useState(false);
  const dragging = useRef(false);
  const startPos = useRef({x:0,y:0});

  useEffect(()=>{
    (async()=>{
      const me = await getCurrentUser();
      const dbProf = me ? await getSeekerProfile(me.user.id) : null;
      const sType = (dbProf && dbProf.mbti_code)
        ? { code: dbProf.mbti_code, values: dbProf.mbti_values||[] }
        : await stGet("seeker_type");
      if(sType) setSeekerType(sType);
      const sLikes = await stGet("likes");
      if(sLikes) setLikes(sLikes);
      const rawManagers = await getAllManagers();
      const submitted = rawManagers.map(m => ({
        id: m.id,
        name: m.name, age: m.age||30, shop: m.shop, genre: m.genre, area: m.area,
        years: m.years||1, staffCount: m.staff_count||5, pay: m.pay||1000,
        retention: m.retention||70, rating: 0, reviews: 0,
        catchphrase: m.catchphrase, habit: m.habit, avoid: m.avoid,
        teamComments: m.team_comments||[],
        mbti: { code: m.mbti_code, values: m.mbti_values||[50,50,50,50],
                coachType: (COACH[m.mbti_code]||{}).name, coachDesc: (COACH[m.mbti_code]||{}).desc },
        photoUrl: m.photo_url||"", storePhotoUrl: m.store_photo_url||"",
        recruiting: m.recruiting, recruitRoles: m.recruit_roles||[],
        bg: "#F2F2F7", ac: T.primary, initials: (m.name||"").slice(0,2),
      }));
      const base = [...SAMPLE,...submitted];
      // Merge in live user-submitted reviews (adds to seeded rating/reviews)
      // and the staff peer assessment of the manager's type.
      const envMap = await getEnvScoresMap();
      const withReviews = await Promise.all(base.map(async m=>{
        const [rv, peers] = await Promise.all([getReviews(m.id), getPeerTypes(m.id)]);
        const peer = peerTypeAggregate(peers);
        // Live survey scores win over the seeded demo values on sample shops.
        const env = envMap[m.id] || m.env;
        const withPeer = { ...m, ...(peer.count>0 ? { peer } : {}), ...(env ? { env } : {}) };
        if (!rv.length) return withPeer;
        const seededSum = (m.rating||0)*(m.reviews||0);
        const userSum = rv.reduce((a,r)=>a+r.rating,0);
        const count = (m.reviews||0)+rv.length;
        return { ...withPeer, rating: Math.round(((seededSum+userSum)/count)*10)/10,
          reviews: count, userReviews: rv };
      }));
      setAllManagers(withReviews);
      // Profile-completion gate: need diagnosis done + profile with name and at least one desired condition
      const full = dbProf ? {
        name: dbProf.name,
        desiredGenres: dbProf.desired_genres||[],
        desiredAreas: dbProf.desired_areas||[],
      } : await stGet("seeker_full_profile");
      const complete = !!(sType && full && full.name &&
        ((full.desiredGenres||[]).length>0 || (full.desiredAreas||[]).length>0));
      setProfileReady(complete);
      // BAN check: is this seeker's account banned by the operator?
      const banned = (await stGet("banned_seekers", true)) || [];
      const myEmail = (full?.email || (await stGet("seeker_email")) || "").toLowerCase();
      setIsBanned(myEmail && banned.includes(myEmail));
    })();
  },[]);

  function getCompat(m) {
    if (!seekerType) return m.compat||75;
    return compatScore(seekerType.values, m.mbti.values);
  }

  function onPointerDown(e) {
    dragging.current=true;
    startPos.current={x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if(!dragging.current) return;
    setDrag({x:e.clientX-startPos.current.x, y:e.clientY-startPos.current.y});
  }
  function onPointerUp(e) {
    if(!dragging.current) return;
    dragging.current=false;
    if(Math.abs(drag.x)>100) { doSwipe(drag.x>0?"like":"pass"); return; }
    // Barely moved → treat it as a tap and page through the card, the way a
    // dating app steps through someone's photos.
    if(e && Math.abs(drag.x)<8 && Math.abs(drag.y)<8) {
      const m = allManagers[cardIdx];
      const total = cardPages(m).length;
      if(total>1) {
        const rect = e.currentTarget.getBoundingClientRect();
        const right = (e.clientX - rect.left) > rect.width/2;
        setCardPage(p => right ? Math.min(total-1, p+1) : Math.max(0, p-1));
      }
    }
    setDrag({x:0,y:0});
  }
  async function doSwipe(dir) {
    const m = allManagers[cardIdx];
    if(dir==="like") {
      const next=[...likes,m.id];
      setLikes(next);
      await stSet("likes",next);
     // One-directional flow: the LIKE reaches the manager via Supabase.
      const me = await getCurrentUser();
      if (me && !String(m.id).startsWith("s")) {
        try { await addLike(me.user.id, m.id); } catch(e) { console.log("addLike:", e.message); }
      }
      await addIncomingLike(m);
      setSentLike(m);
    }
    setExitDir(dir); setExiting(true);
    setTimeout(()=>{ setCardIdx(i=>i+1); setCardPage(0); setDrag({x:0,y:0}); setExiting(false); setExitDir(null); },350);
  }
  async function toggleLike(id) {
    const wasLiked = likes.includes(id);
    const next = wasLiked?likes.filter(x=>x!==id):[...likes,id];
    setLikes(next);
    await stSet("likes",next);
    const m = allManagers.find(x=>x.id===id);
    if(!m) return;
    if(!wasLiked) {
      const me = await getCurrentUser();
      if (me && !String(m.id).startsWith("s")) {
        try { await addLike(me.user.id, m.id); } catch(e) { console.log("addLike:", e.message); }
      }
      await addIncomingLike(m);
      setSentLike(m);
    }
    else {
      // Un-LIKE withdraws the pending like (but never removes an existing match).
      const email = (await stGet("seeker_full_profile"))?.email || (await stGet("seeker_email")) || "";
      if(email) await removeIncomingLike(id, email);
    }
  }

  const hint = drag.x>60?"like":drag.x<-60?"pass":null;
  const rot = drag.x*0.04;
  const cardStyle = exiting
    ? {transform:`translateX(${exitDir==="like"?"150%":"-150%"}) rotate(${exitDir==="like"?15:-15}deg)`,transition:"transform 0.35s ease-out"}
    : {transform:`translateX(${drag.x}px) translateY(${Math.abs(drag.y)*0.04}px) rotate(${rot}deg)`,transition:dragging.current?"none":"transform 0.2s ease"};

  const done = cardIdx >= allManagers.length;

  const listManagers = allManagers
    .filter(m=>filterGenre==="すべて"||m.genre===filterGenre)
    .filter(m=>filterArea==="すべて"||m.area===filterArea)
    .filter(m=>!search||m.name.includes(search)||m.shop.includes(search))
    .sort((a,b)=>{
      if(sort==="compat") return getCompat(b)-getCompat(a);
      if(sort==="pay") return b.pay-a.pay;
      return b.rating-a.rating;
    });

  const curM = allManagers[cardIdx];
  const nextM = allManagers[cardIdx+1];

  // Loading state while checking profile completion
  if (profileReady===null) {
    return (
      <div style={{ background:T.bg, minHeight:"100vh" }}>
        <TopBar title="店長を探す"/>
        <div style={{ padding:"60px 0", textAlign:"center", color:T.sub, fontSize:13 }}>読み込み中…</div>
      </div>
    );
  }

  // Banned account: block access entirely
  if (isBanned) {
    return (
      <div style={{ background:T.bg, minHeight:"100vh" }}>
        <TopBar title="店長を探す"/>
        <div style={{ padding:"56px 32px", textAlign:"center" }}>
          <div style={{ fontSize:52, marginBottom:16 }}>🚫</div>
          <div style={{ fontSize:18, fontWeight:800, color:T.text, marginBottom:10 }}>
            アカウントが利用停止中です
          </div>
          <div style={{ fontSize:13, color:T.sub, lineHeight:1.7 }}>
            現在このアカウントは運営により利用を制限されています。<br/>
            心当たりがない場合は運営までお問い合わせください。
          </div>
        </div>
      </div>
    );
  }

  // Gate: force profile completion before allowing swipe/search
  if (!profileReady) {
    return (
      <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:80 }}>
        <TopBar title="店長を探す"/>
        <div style={{ padding:"40px 28px", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center" }}>
          <div style={{ fontSize:52, marginBottom:16 }}>📝</div>
          <div style={{ fontSize:19, fontWeight:800, color:T.text, marginBottom:8 }}>
            まずプロフィールを完成させましょう
          </div>
          <div style={{ fontSize:13, color:T.sub, lineHeight:1.7, marginBottom:24 }}>
            店長を探すには、プロフィールの入力とタイプ診断が必要です。<br/>
            あなたの価値観を登録すると、相性のいい店長から順に表示されます。
          </div>

          {/* Checklist */}
          <div style={{ width:"100%", background:"#fff", borderRadius:16, border:`1px solid ${T.border}`,
            padding:"16px 18px", marginBottom:24, textAlign:"left" }}>
            {[
              ["プロフィール情報の入力", "名前・希望条件など"],
              ["バイト価値観の診断", "8つの質問（約1分）"],
            ].map(([t,s],i)=>(
              <div key={i} style={{ display:"flex", alignItems:"center", gap:12,
                paddingBottom:i===0?12:0, marginBottom:i===0?12:0,
                borderBottom:i===0?`1px solid ${T.border}`:"none" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", background:`${T.primary}15`,
                  display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0,
                  fontSize:12, fontWeight:800, color:T.primary }}>{i+1}</div>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:T.text }}>{t}</div>
                  <div style={{ fontSize:11, color:T.sub }}>{s}</div>
                </div>
              </div>
            ))}
          </div>

          <button onClick={()=>nav("profile")} style={{ width:"100%", padding:"15px",
            background:T.primary, color:"#fff", border:"none", borderRadius:12,
            fontSize:15, fontWeight:700, cursor:"pointer" }}>
            プロフィールを入力する
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:80 }}>
      <TopBar title="店長を探す" onBell={()=>nav("notifications")}/>

      {/* Tab */}
      <div style={{ background:"#fff", display:"flex", borderBottom:`1px solid ${T.border}`,
        position:"sticky", top:56, zIndex:99 }}>
        {[["swipe","スワイプ"],["list","一覧"]].map(([k,l])=>(
          <button key={k} onClick={()=>setMode(k)} style={{
            flex:1, padding:"12px 0", border:"none", background:"none", cursor:"pointer",
            fontSize:13, fontWeight:700,
            color:mode===k?T.primary:T.sub,
            borderBottom:`2px solid ${mode===k?T.primary:"transparent"}` }}>{l}</button>
        ))}
      </div>

      {/* ── Swipe Mode ── */}
      {mode==="swipe" && (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"20px 0" }}>
          {/* Dots */}
          <div style={{ display:"flex", gap:4, marginBottom:16 }}>
            {allManagers.slice(0,Math.min(8,allManagers.length)).map((_,i)=>(
              <div key={i} style={{ height:6, borderRadius:3, width:i===cardIdx?18:7, transition:"all 0.3s",
                background:i<cardIdx?T.like:i===cardIdx?T.primary:"#E0E0E0" }}/>
            ))}
          </div>

          {done ? (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14, paddingTop:60 }}>
              <div style={{ fontSize:56 }}>✅</div>
              <div style={{ fontSize:18, fontWeight:700 }}>全員チェック済み！</div>
              <div style={{ fontSize:13, color:T.sub }}>LIKEした店長：{likes.length}人</div>
              <Btn label="もう一度見る" onClick={()=>{ setCardIdx(0); setCardPage(0); }} variant="primary"/>
              <Btn label="一覧で見る" onClick={()=>setMode("list")} variant="ghost"/>
            </div>
          ) : (
            <>
              {/* Card Stack */}
              <div style={{ position:"relative", width:320, height:480 }}>
                {nextM && (
                  <div style={{ position:"absolute", inset:0, background:"#fff", borderRadius:24,
                    overflow:"hidden", pointerEvents:"none", transform:"scale(0.94) translateY(10px)",
                    border:`1px solid ${T.border}` }}>
                    <SwipeCard m={nextM} compat={getCompat(nextM)}/>
                  </div>
                )}
                <div style={{ position:"absolute", inset:0, background:"#fff", borderRadius:24,
                  overflow:"hidden", userSelect:"none", touchAction:"none",
                  border:`1px solid ${T.border}`, cursor:dragging.current?"grabbing":"grab", ...cardStyle }}
                  onPointerDown={onPointerDown} onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
                  {hint==="like" && (
                    <div style={{ position:"absolute", top:20, left:16, zIndex:20,
                      border:`3px solid ${T.like}`, borderRadius:8, padding:"5px 12px",
                      color:T.like, fontSize:19, fontWeight:900, transform:"rotate(-15deg)",
                      opacity:Math.min(1,(drag.x-60)/60) }}>LIKE ♥</div>
                  )}
                  {hint==="pass" && (
                    <div style={{ position:"absolute", top:20, right:16, zIndex:20,
                      border:`3px solid ${T.pass}`, borderRadius:8, padding:"5px 12px",
                      color:T.pass, fontSize:19, fontWeight:900, transform:"rotate(15deg)",
                      opacity:Math.min(1,(-drag.x-60)/60) }}>PASS ✗</div>
                  )}
                  <SwipeCard m={curM} compat={getCompat(curM)} page={cardPage}/>
                </div>
              </div>
              {cardPages(curM).length>1 && (()=>{
                const ps = cardPages(curM);
                const next = ps[Math.min(cardPage, ps.length-1)+1];
                return (
                  <div style={{ fontSize:10, color:T.sub, marginTop:8 }}>
                    {next
                      ? `カードの右側をタップすると${CARD_PAGE_LABEL[next]}を表示します`
                      : "カードの左側をタップすると前のページに戻ります"}
                  </div>
                );
              })()}

              {/* Buttons */}
              <div style={{ display:"flex", gap:24, marginTop:20, alignItems:"center" }}>
                <button onClick={()=>doSwipe("pass")} style={{ width:58, height:58, borderRadius:"50%",
                  border:`2px solid ${T.pass}`, background:"#fff",
                  display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
                  <X size={24} color={T.pass}/>
                </button>
                <span style={{ fontSize:12, color:"#CCC" }}>{cardIdx+1}/{allManagers.length}</span>
                <button onClick={()=>doSwipe("like")} style={{ width:68, height:68, borderRadius:"50%",
                  border:"none", background:T.like,
                  display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
                  <Heart size={28} color="#fff" fill="#fff"/>
                </button>
              </div>
              <div style={{ fontSize:11, color:"#CCC", marginTop:8 }}>← ドラッグしてスワイプ →</div>
            </>
          )}
        </div>
      )}

      {/* ── List Mode ── */}
      {mode==="list" && (
        <div style={{ padding:14 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, background:"#fff", borderRadius:12,
            padding:"9px 14px", border:`1px solid ${T.border}`, marginBottom:12 }}>
            <Search size={15} color={T.sub}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="店名・店長名で検索"
              style={{ border:"none", outline:"none", fontSize:14, color:T.text, flex:1, background:"transparent", fontFamily:"inherit" }}/>
          </div>

          {/* Filters */}
          <div style={{ display:"flex", gap:6, marginBottom:10, overflowX:"auto", paddingBottom:2 }}>
            {["すべて",...GENRES].map(g=>(
              <button key={g} onClick={()=>setFilterGenre(g)} style={{ flexShrink:0, padding:"5px 12px", borderRadius:20,
                border:filterGenre===g?"none":`1px solid ${T.border}`,
                fontSize:11, fontWeight:600, cursor:"pointer",
                background:filterGenre===g?T.primary:"#fff", color:filterGenre===g?"#fff":T.sub }}>{g}</button>
            ))}
          </div>
          <div style={{ display:"flex", gap:6, marginBottom:14 }}>
            {[["compat","相性順"],["pay","時給順"],["rating","評価順"]].map(([k,l])=>(
              <button key={k} onClick={()=>setSort(k)} style={{ padding:"5px 12px", borderRadius:8, border:"none",
                fontSize:11, fontWeight:600, cursor:"pointer",
                background:sort===k?T.text:"#F2F2F7", color:sort===k?"#fff":T.sub }}>{l}</button>
            ))}
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {listManagers.map(m=>{
              const compat=getCompat(m);
              const cc=compat>=80?T.like:compat>=60?"#FF9F0A":T.pass;
              const isLiked=likes.includes(m.id);
              return (
                <div key={m.id} style={{ background:"#fff", borderRadius:16, overflow:"hidden",
                  display:"flex", border:`1px solid ${T.border}` }}>
                  <div style={{ width:80, flexShrink:0, overflow:"hidden", alignSelf:"stretch", background:m.bg }}>
                    <Avatar m={m} size={80} round={false}/>
                  </div>
                  <div style={{ padding:"11px 12px", flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div style={{ minWidth:0 }}>
                        <div style={{ fontSize:14, fontWeight:700, color:T.text }}>{m.name}</div>
                        <div style={{ fontSize:11, color:T.sub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", maxWidth:160 }}>{m.shop}</div>
                      </div>
                      <button onClick={()=>toggleLike(m.id)} style={{ background:"none", border:"none", cursor:"pointer", padding:"0 0 0 8px", flexShrink:0 }}>
                        <Heart size={18} color={isLiked?T.primary:"#E0E0E0"} fill={isLiked?T.primary:"none"}/>
                      </button>
                    </div>
                    <div style={{ display:"flex", gap:6, marginTop:5, alignItems:"center", flexWrap:"wrap" }}>
                      <span style={{ fontSize:9, color:m.ac }}>
                        自己<span style={{ fontFamily:"monospace", fontSize:10, fontWeight:700, marginLeft:3 }}>{m.mbti.code}</span>
                      </span>
                      <span style={{ fontSize:9, color:T.sub, background:"#F2F2F7",
                        borderRadius:10, padding:"1px 7px" }}>
                        {m.peer?.count>0 ? (
                          <>他者<span style={{ fontFamily:"monospace", fontWeight:700, marginLeft:3 }}>{m.peer.code}</span>・{m.peer.count}人</>
                        ) : "他者評価なし"}
                      </span>
                      {m.rating>0 && <span style={{ fontSize:10, color:"#FF9F0A" }}>{"★".repeat(Math.round(m.rating))}</span>}
                    </div>
                    <div style={{ marginTop:7 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", fontSize:9, color:T.sub, marginBottom:2 }}>
                        <span>あなたとの相性</span>
                        <span style={{ fontWeight:700, color:cc }}>{compat}%</span>
                      </div>
                      <div style={{ height:3, background:"#F2F2F7", borderRadius:2, overflow:"hidden" }}>
                        <div style={{ height:"100%", borderRadius:2, width:`${compat}%`, background:cc }}/>
                      </div>
                    </div>
                    <div style={{ display:"flex", gap:10, marginTop:7 }}>
                      <span style={{ fontSize:12, fontWeight:600, color:T.text }}>¥{m.pay}<span style={{ color:T.sub, fontWeight:400 }}>/h</span></span>
                      {m.retention>0 && <span style={{ fontSize:12, fontWeight:600, color:T.text }}>{m.retention}%<span style={{ color:T.sub, fontWeight:400 }}> 継続</span></span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sentLike && (
        <LikeSentToast manager={sentLike} onDone={()=>setSentLike(null)}/>
      )}
    </div>
  );
}

// Brief confirmation shown after a seeker sends a LIKE (one-directional flow).
function LikeSentToast({ manager, onDone }) {
  useEffect(()=>{ const t=setTimeout(onDone, 2200); return ()=>clearTimeout(t); },[]);
  return (
    <div style={{ position:"fixed", left:0, right:0, bottom:96, display:"flex", justifyContent:"center", zIndex:400, pointerEvents:"none" }}>
      <div style={{ background:"rgba(28,28,30,0.95)", color:"#fff", borderRadius:24,
        padding:"12px 20px", display:"flex", alignItems:"center", gap:10, maxWidth:"85%",
        boxShadow:"0 8px 24px rgba(0,0,0,0.25)" }}>
        <Heart size={18} color={T.like} fill={T.like}/>
        <div style={{ fontSize:13, lineHeight:1.4 }}>
          <b>{manager.shop}</b> にLIKEを送りました。<br/>
          <span style={{ fontSize:11, color:"#bbb" }}>店長が確認するとマッチが成立します</span>
        </div>
      </div>
    </div>
  );
}

// ── Match Modal (celebration + email preview) ───────────────────────────────
function MatchModal({ manager, compat, email, onClose, onGoMatches, seekerName }) {
  const [showMail, setShowMail] = useState(false);
  const ct = COACH[manager.mbti.code] || {};
  // When a seekerName is passed, this modal is being shown to the MANAGER who
  // just liked that seeker back. Otherwise it's the seeker's view of the match.
  const forManager = !!seekerName;
  return (
    <div style={{ position:"fixed", inset:0, zIndex:500,
      background:"rgba(0,0,0,0.55)", display:"flex", alignItems:"center", justifyContent:"center",
      padding:20 }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:360,
        background:"#fff", borderRadius:24, overflow:"hidden", maxHeight:"88vh", overflowY:"auto" }}>
        {!showMail ? (
          <div>
            {/* Celebration header */}
            <div style={{ background:`linear-gradient(135deg, ${T.primary}, #FF7A6E)`,
              padding:"36px 24px 28px", textAlign:"center", position:"relative" }}>
              <div style={{ fontSize:13, fontWeight:700, color:"rgba(255,255,255,0.85)", letterSpacing:2, marginBottom:6 }}>
                IT'S A MATCH!
              </div>
              <div style={{ fontSize:26, fontWeight:900, color:"#fff", marginBottom:20 }}>
                マッチしました🎉
              </div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:14 }}>
                <div style={{ width:70, height:70, borderRadius:"50%", background:"rgba(255,255,255,0.3)",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  border:"3px solid #fff", fontSize:24 }}>🙋</div>
                <Heart size={28} color="#fff" fill="#fff"/>
                <div style={{ width:70, height:70, borderRadius:"50%", overflow:"hidden",
                  border:"3px solid #fff", background:manager.bg, flexShrink:0 }}>
                  <Avatar m={manager} size={70} round={true}/>
                </div>
              </div>
            </div>

            {/* Info */}
            <div style={{ padding:"20px 24px 24px" }}>
              <div style={{ textAlign:"center", marginBottom:16 }}>
                <div style={{ fontSize:17, fontWeight:700, color:T.text }}>
                  {forManager ? `${seekerName}さん` : manager.name}
                </div>
                <div style={{ fontSize:12, color:T.sub, marginTop:2 }}>
                  {forManager ? "があなたにLIKEを送っていました" : manager.shop}
                </div>
                {!forManager && (
                  <div style={{ display:"inline-flex", alignItems:"center", gap:6, marginTop:10,
                    background:manager.bg, borderRadius:20, padding:"5px 14px" }}>
                    <span style={{ fontSize:12, fontWeight:700, color:manager.ac }}>{ct.name}</span>
                    <span style={{ fontFamily:"monospace", fontSize:11, fontWeight:700, color:manager.ac, opacity:0.7 }}>{manager.mbti.code}</span>
                  </div>
                )}
                <div style={{ fontSize:13, color:T.sub, marginTop:10 }}>
                  相性 <span style={{ fontWeight:800, color:compat>=80?T.like:"#FF9F0A" }}>{compat}%</span>
                </div>
              </div>

              {/* Email sent notice */}
              <div style={{ background:"#F0FAF2", border:`1px solid ${T.like}33`, borderRadius:12,
                padding:"12px 14px", marginBottom:16, display:"flex", gap:10, alignItems:"flex-start" }}>
                <Check size={18} color={T.like} style={{ flexShrink:0, marginTop:1 }}/>
                <div>
                  <div style={{ fontSize:12, fontWeight:600, color:T.text }}>確認メールを送信しました</div>
                  <div style={{ fontSize:11, color:T.sub, marginTop:2, wordBreak:"break-all" }}>{email.to}</div>
                  <button onClick={()=>setShowMail(true)} style={{ background:"none", border:"none",
                    padding:0, marginTop:4, fontSize:11, color:T.primary, fontWeight:600, cursor:"pointer" }}>
                    送信内容を確認する →
                  </button>
                </div>
              </div>

              <Btn label="メッセージを送る" onClick={onGoMatches} full/>
              <div style={{ textAlign:"center", marginTop:8 }}>
                <button onClick={onClose} style={{ background:"none", border:"none",
                  cursor:"pointer", fontSize:13, color:T.sub, padding:"6px" }}>スワイプを続ける</button>
              </div>
            </div>
          </div>
        ) : (
          /* Email preview */
          <div style={{ padding:"20px" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
              <span style={{ fontSize:15, fontWeight:700, color:T.text }}>送信メールプレビュー</span>
              <button onClick={()=>setShowMail(false)} style={{ background:"none", border:"none", cursor:"pointer", padding:0 }}>
                <X size={20} color={T.sub}/>
              </button>
            </div>
            <div style={{ border:`1px solid ${T.border}`, borderRadius:12, overflow:"hidden" }}>
              <div style={{ background:"#F7F7F7", padding:"12px 14px", borderBottom:`1px solid ${T.border}` }}>
                <div style={{ display:"flex", gap:8, marginBottom:6 }}>
                  <span style={{ fontSize:11, color:T.sub, width:40, flexShrink:0 }}>宛先</span>
                  <span style={{ fontSize:11, color:T.text, wordBreak:"break-all" }}>{email.to}</span>
                </div>
                <div style={{ display:"flex", gap:8 }}>
                  <span style={{ fontSize:11, color:T.sub, width:40, flexShrink:0 }}>件名</span>
                  <span style={{ fontSize:11, color:T.text, fontWeight:600 }}>{email.subject}</span>
                </div>
              </div>
              <pre style={{ padding:"14px", fontSize:11.5, color:T.text, lineHeight:1.7,
                whiteSpace:"pre-wrap", fontFamily:"inherit", margin:0 }}>{email.body}</pre>
            </div>
            <div style={{ fontSize:10, color:T.sub, marginTop:10, lineHeight:1.5 }}>
              ※ デモ版のため実際の送信は行われません。本番では登録メールアドレスへ自動送信されます。
            </div>
            <div style={{ marginTop:14 }}>
              <Btn label="閉じる" onClick={()=>setShowMail(false)} full variant="outline"/>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Which pages this card has. Page 0 is the manager; page 1 is the shop's
// 在籍者アンケート, and only exists once somebody has answered it.
function cardPages(m) {
  const pages = ["profile", "type"];
  if (m?.env && typeof m.env.relations === "number") pages.push("env");
  return pages;
}
const CARD_PAGE_LABEL = { profile:"店長のプロフィール", type:"自己評価と他者評価", env:"職場環境" };

function gapLabel(g) {
  return g<=15 ? "ほぼ一致" : g<=30 ? "やや差あり" : "差が大きい";
}

function SwipeCard({ m, compat, page=0 }) {
  const [imgErr, setImgErr] = useState(false);
  const [storeImgErr, setStoreImgErr] = useState(false);
  const cc = compat>=80?T.like:compat>=60?"#FF9F0A":T.pass;
  const pages = cardPages(m);
  const view = pages[Math.min(page, pages.length-1)] || "profile";
  const overall = envOverall(m.env);

  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", position:"relative",
      textAlign:"left", lineHeight:1.35 }}>
      {/* Page indicator — tap the card's left/right half to move between pages */}
      {pages.length>1 && (
        <div style={{ position:"absolute", top:7, left:10, right:10, display:"flex", gap:4, zIndex:20 }}>
          {pages.map((_,i)=>{
            const on = i===Math.min(page,pages.length-1);
            return (
              <div key={i} style={{ flex:1, height:3, borderRadius:2,
                background: view!=="profile"
                  ? (on ? "#C7C7CC" : "#EFEFF4")
                  : (on ? "#fff" : "rgba(255,255,255,0.4)") }}/>
            );
          })}
        </div>
      )}

      {/* Page 1: the shop's own page — no photo, the survey fills the card */}
      {view==="type" ? (
        <div style={{ flex:1, minHeight:0, overflow:"hidden", padding:"22px 18px 16px",
          display:"flex", flexDirection:"column" }}>
          <div style={{ flexShrink:0 }}>
            <div style={{ fontSize:15, fontWeight:700, color:T.text, overflow:"hidden",
              textOverflow:"ellipsis", whiteSpace:"nowrap" }}>🏆 {m.name}店長のタイプ</div>
            <div style={{ fontSize:11, color:T.sub, marginTop:2 }}>
              店長自身の回答と、一緒に働くスタッフからの見え方
            </div>
          </div>
          <div style={{ display:"flex", gap:6, marginTop:12, flexShrink:0 }}>
            <div style={{ flex:1, minWidth:0, background:m.bg, borderRadius:10, padding:"8px 10px" }}>
              <div style={{ fontSize:9, fontWeight:600, color:m.ac, marginBottom:2 }}>自己評価</div>
              <div style={{ fontFamily:"monospace", fontSize:13, fontWeight:800, color:m.ac }}>{m.mbti.code}</div>
              <div style={{ fontSize:10, color:m.ac, marginTop:1, overflow:"hidden",
                textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{COACH[m.mbti.code]?.name||""}</div>
            </div>
            <div style={{ flex:1, minWidth:0, background:"#F2F2F7", borderRadius:10, padding:"8px 10px" }}>
              <div style={{ fontSize:9, fontWeight:600, color:T.sub, marginBottom:2 }}>
                他者評価{m.peer?.count>0 ? `・スタッフ${m.peer.count}人` : ""}
              </div>
              {m.peer?.count>0 ? (
                <>
                  <div style={{ fontFamily:"monospace", fontSize:13, fontWeight:800, color:T.text }}>{m.peer.code}</div>
                  <div style={{ fontSize:10, color:T.sub, marginTop:1, overflow:"hidden",
                    textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{COACH[m.peer.code]?.name||""}</div>
                </>
              ) : (
                <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginTop:4 }}>まだありません</div>
              )}
            </div>
          </div>
          <div style={{ marginTop:14, flex:1, minHeight:0, overflow:"hidden" }}>
            <TypeCompare selfValues={m.mbti.values} peer={m.peer} ac={m.ac}/>
          </div>
          <div style={{ flexShrink:0, fontSize:10, color:T.sub, lineHeight:1.5 }}>
            {m.peer?.count>0
              ? (()=>{ const g = typeGap(m.mbti.values, m.peer.values);
                  return `自己評価と他者評価の差は平均${g}ポイント（${gapLabel(g)}）`; })()
              : "この店で働くスタッフが店長タイプを答えると、ここに他者評価が並びます"}
          </div>
        </div>
      ) : view==="env" ? (
        <div style={{ flex:1, minHeight:0, overflow:"hidden", padding:"22px 18px 16px",
          display:"flex", flexDirection:"column" }}>
          <div style={{ flexShrink:0 }}>
            <div style={{ fontSize:15, fontWeight:700, color:T.text, overflow:"hidden",
              textOverflow:"ellipsis", whiteSpace:"nowrap" }}>📍 {m.shop}</div>
            <div style={{ fontSize:11, color:T.sub, marginTop:2 }}>
              {m.name}店長{m.pay ? ` ・ 時給¥${m.pay}` : ""}
            </div>
          </div>

          <div style={{ flexShrink:0, borderTop:`1px solid ${T.border}`, marginTop:12, paddingTop:12 }}>
            <div style={{ fontSize:12, fontWeight:700, color:T.text }}>総合評価（在籍者アンケート）</div>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:6 }}>
              <StarRating value={Math.round(overall||0)} size={16} readOnly/>
              <span style={{ fontSize:24, fontWeight:800, color:T.text, lineHeight:1 }}>{overall ?? "-"}</span>
              <span style={{ fontSize:10, color:T.sub, marginLeft:"auto" }}>回答{m.env.n}名</span>
            </div>
            <div style={{ fontSize:9, color:T.sub, marginTop:5 }}>
              3軸の平均（{m.env.relations}＋{m.env.shift}＋{m.env.stamina}）÷ 3
            </div>
          </div>

          {/* Radar takes the leftover height, so nothing is ever clipped */}
          <div style={{ flex:1, minHeight:120, display:"flex", justifyContent:"center",
            alignItems:"center", marginTop:4, overflow:"hidden" }}>
            <EnvRadar values={[m.env.relations, m.env.shift, m.env.stamina]}
              labels={CONDITION_QUESTIONS.map(q=>q.short)} fill/>
          </div>

          <div style={{ flexShrink:0, display:"flex", flexDirection:"column", gap:7 }}>
            {CONDITION_QUESTIONS.map((q,i)=>{
              const v = [m.env.relations, m.env.shift, m.env.stamina][i];
              return (
                <div key={q.key} style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:10, color:T.sub, width:76, flexShrink:0 }}>{q.short}</span>
                  <div style={{ flex:1, height:7, background:"#EFEFF4", borderRadius:4, overflow:"hidden" }}>
                    <div style={{ height:"100%", borderRadius:4, background:T.primary,
                      width:`${Math.max(0,Math.min(100,(v/5)*100))}%` }}/>
                  </div>
                  <span style={{ fontSize:12, fontWeight:800, color:T.text, width:26,
                    textAlign:"right", flexShrink:0 }}>{v}</span>
                </div>
              );
            })}
          </div>

          {m.rating>0 && (
            <div style={{ flexShrink:0, display:"flex", alignItems:"center", gap:6, marginTop:10,
              background:"#FFFBF0", borderRadius:9, padding:"6px 10px" }}>
              <StarRating value={Math.round(m.rating)} size={11} readOnly/>
              <span style={{ fontSize:11, fontWeight:700, color:"#B45309" }}>{m.rating}</span>
              <span style={{ fontSize:9, color:T.sub }}>／{m.reviews||0}件のクチコミ</span>
            </div>
          )}

          <div style={{ flexShrink:0, fontSize:8, color:T.sub, marginTop:8, lineHeight:1.4 }}>
            体力面の余裕は高いほど無理なく働けていることを表します
          </div>
        </div>
      ) : (
      /* Page 0: the manager */
      <>
      <div style={{ height:220, background:m.bg, position:"relative", overflow:"hidden", flexShrink:0 }}>
        {!imgErr && m.photoUrl ? (
          <img src={m.photoUrl} alt={m.name} onError={()=>setImgErr(true)}
            style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition:"center top" }}/>
        ) : (
          <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ width:96, height:96, borderRadius:"50%", background:m.ac,
              display:"flex", alignItems:"center", justifyContent:"center",
              color:"#fff", fontSize:28, fontWeight:700 }}>{m.initials}</div>
          </div>
        )}
        <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom, transparent 60%, rgba(0,0,0,0.3) 100%)", pointerEvents:"none" }}/>
        <div style={{ position:"absolute", top: pages.length>1 ? 18 : 10, left:12,
          background: m.recruiting!==false ? "rgba(52,199,89,0.95)" : "rgba(0,0,0,0.5)",
          borderRadius:20, padding:"4px 11px", fontSize:10, fontWeight:700, color:"#fff" }}>
          {m.recruiting!==false ? "🟢 募集中" : "募集停止中"}
        </div>
        <div style={{ position:"absolute", bottom:10, left:12, right:12,
          background:"rgba(255,255,255,0.88)", borderRadius:20, padding:"4px 12px",
          fontSize:10, fontWeight:500, color:T.text, textAlign:"center" }}>📍 {m.shop}</div>
      </div>
      <div style={{ padding:"12px 14px 10px", flex:1, minHeight:0, overflow:"hidden",
        display:"flex", flexDirection:"column" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <div style={{ fontSize:17, fontWeight:700, color:T.text }}>
              {m.name}<span style={{ fontSize:12, fontWeight:400, color:T.sub, marginLeft:5 }}>{m.age}歳</span>
            </div>
            <div style={{ display:"flex", gap:6, alignItems:"center", marginTop:4 }}>
              <span style={{ fontFamily:"monospace", fontSize:11, fontWeight:700, color:m.ac }}>{m.mbti.code}</span>
            </div>
          </div>
          <CompatCircle value={compat} size={56}/>
        </div>
        {/* Coach type — the manager's own answers, and how the staff see them */}
        <div style={{ display:"flex", gap:6, marginTop:10 }}>
          <div style={{ flex:1, minWidth:0, background:m.bg, borderRadius:10, padding:"8px 10px" }}>
            <div style={{ fontSize:9, fontWeight:600, color:m.ac, marginBottom:2 }}>
              🏆 自己評価
            </div>
            <div style={{ fontSize:12, fontWeight:700, color:m.ac, overflow:"hidden",
              textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{COACH[m.mbti.code]?.name||""}</div>
          </div>
          <div style={{ flex:1, minWidth:0, background:"#F2F2F7", borderRadius:10, padding:"8px 10px" }}>
            <div style={{ fontSize:9, fontWeight:600, color:T.sub, marginBottom:2 }}>
              🧭 他者評価{m.peer?.count>0 ? `・スタッフ${m.peer.count}人` : ""}
            </div>
            <div style={{ fontSize:12, fontWeight:700, color:m.peer?.count>0 ? T.text : T.sub, overflow:"hidden",
              textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              {m.peer?.count>0 ? (COACH[m.peer.code]?.name||"") : "まだありません"}
            </div>
          </div>
        </div>
        {/* Quote */}
        {m.catchphrase && (
          <div style={{ background:"#F7F7F7", borderRadius:10, padding:"7px 10px", marginTop:8,
            fontSize:11, color:T.sub, fontStyle:"italic", lineHeight:1.5,
            flexShrink:1, minHeight:0,
            overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>「{m.catchphrase}」</div>
        )}
        {/* Recruiting roles */}
        {m.recruiting!==false && (m.recruitRoles||[]).length>0 && (
          <div style={{ display:"flex", gap:5, marginTop:8, overflow:"hidden",
            height:22, flexShrink:1, minHeight:0 }}>
            {(m.recruitRoles||[]).slice(0,3).map((r,i)=>(
              <span key={i} style={{ fontSize:10, fontWeight:600, color:m.ac, background:m.bg,
                borderRadius:20, padding:"3px 9px", whiteSpace:"nowrap" }}>{r}</span>
            ))}
          </div>
        )}
        {/* Stats — pinned to the bottom so it stays visible on any font */}
        <div style={{ display:"flex", marginTop:"auto", paddingTop:10, flexShrink:0 }}>
          {[[`¥${m.pay}`,"時給"],[`${m.retention>0?m.retention+"%":"-"}`,"3ヶ月継続"],[`${m.reviews||0}件`,"口コミ"]].map(([v,l],i)=>(
            <div key={l} style={{ flex:1, textAlign:"center", borderLeft:i>0?`1px solid #F0F0F0`:"none" }}>
              <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{v}</div>
              <div style={{ fontSize:9, color:T.sub }}>{l}</div>
            </div>
          ))}
        </div>
      </div>
      </>
      )}
    </div>
  );
}

// ── Chat Modal ──────────────────────────────────────────────────────────────
function ChatModal({ match, viewerRole, onClose }) {
  const [thread, setThread] = useState([]);
  const [text, setText] = useState("");
  const scrollRef = useRef(null);
  const me = viewerRole==="manager" ? "manager" : "seeker";

  // Supabaseからメッセージを読み込む＋リアルタイム購読
  useEffect(()=>{
    let channel;
    (async()=>{
      // 初回読み込み
      const msgs = await getMessages(match.id).catch(()=>[]);
      setThread(msgs.map(m=>({ from: m.sender_role, text: m.body })));
      // リアルタイム購読：新着が来たら追加
      channel = subscribeMessages(match.id, (newMsg)=>{
        setThread(prev=>[...prev, { from: newMsg.sender_role, text: newMsg.body }]);
      });
    })();
    return ()=>{ if(channel) supabase.removeChannel(channel); };
  },[match.id]);
  useEffect(()=>{ if(scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; },[thread]);

  async function send() {
    if(!text.trim()) return;
    const body = text.trim();
    setText("");
    const meUser = await getCurrentUser();
    if (meUser) {
      try {
        await sendMessage(match.id, meUser.user.id, me, body);
        // 自分の画面にも即反映（購読が拾わない場合の保険）
        setThread(prev=>[...prev, { from: me, text: body }]);
      } catch(e) { console.log("send message:", e.message); }
    }
  }

  const otherName = viewerRole==="manager"
    ? (match.seekerName || "学生")
    : match.managerName;

  return (
    <div style={{ position:"fixed", inset:0, zIndex:600, background:"rgba(0,0,0,0.5)",
      display:"flex", alignItems:"flex-end", justifyContent:"center" }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:480,
        height:"85vh", background:"#fff", borderTopLeftRadius:20, borderTopRightRadius:20,
        display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Header */}
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${T.border}`,
          display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:"50%", background:"#F2F2F7",
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>
            {viewerRole==="manager"?"🙋":"🏪"}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:15, fontWeight:700, color:T.text }}>{otherName}</div>
            <div style={{ fontSize:11, color:T.sub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{match.shop}</div>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", padding:4 }}>
            <X size={22} color={T.sub}/>
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} style={{ flex:1, overflowY:"auto", padding:"16px",
          display:"flex", flexDirection:"column", gap:10, background:"#FAFAFA" }}>
          <div style={{ textAlign:"center", fontSize:10, color:T.sub, marginBottom:4 }}>
            マッチしました 🎉 会話を始めましょう
          </div>
          {thread.map((msg,i)=>{
            const mine = msg.from===me;
            return (
              <div key={i} style={{ display:"flex", justifyContent:mine?"flex-end":"flex-start" }}>
                <div style={{ maxWidth:"75%", padding:"9px 13px", borderRadius:16,
                  background:mine?T.primary:"#fff", color:mine?"#fff":T.text,
                  border:mine?"none":`1px solid ${T.border}`,
                  fontSize:13, lineHeight:1.5, borderBottomRightRadius:mine?4:16,
                  borderBottomLeftRadius:mine?16:4 }}>
                  {msg.text}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick replies (seeker only) */}
        {viewerRole!=="manager" && (
          <div style={{ display:"flex", gap:6, padding:"8px 12px 0", overflowX:"auto" }}>
            {["シフトの相談をしたいです","面接はいつ可能ですか？","職場の雰囲気を教えてください"].map(q=>(
              <button key={q} onClick={()=>setText(q)} style={{ flexShrink:0, padding:"6px 12px",
                borderRadius:16, border:`1px solid ${T.border}`, background:"#fff",
                fontSize:11, color:T.sub, cursor:"pointer", whiteSpace:"nowrap" }}>{q}</button>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={{ padding:"12px", borderTop:`1px solid ${T.border}`,
          display:"flex", gap:8, alignItems:"center" }}>
          <input value={text} onChange={e=>setText(e.target.value)}
            onKeyDown={e=>{ if(e.key==="Enter") send(); }}
            placeholder="メッセージを入力"
            style={{ flex:1, padding:"11px 14px", border:`1.5px solid ${T.border}`,
              borderRadius:22, fontSize:14, outline:"none", fontFamily:"inherit", color:T.text }}/>
          <button onClick={send} disabled={!text.trim()} style={{ width:42, height:42,
            borderRadius:"50%", border:"none", background:text.trim()?T.primary:"#E0E0E0",
            cursor:text.trim()?"pointer":"default", display:"flex", alignItems:"center",
            justifyContent:"center", flexShrink:0 }}>
            <ArrowRight size={20} color="#fff"/>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Star rating (interactive or display) ────────────────────────────────────
function StarRating({ value, onChange, size=28, readOnly=false }) {
  return (
    <div style={{ display:"flex", gap:4 }}>
      {[1,2,3,4,5].map(n=>(
        <button key={n} onClick={()=>!readOnly && onChange && onChange(n)}
          disabled={readOnly}
          style={{ background:"none", border:"none", padding:0,
            cursor:readOnly?"default":"pointer", lineHeight:1 }}>
          <Star size={size} color="#FF9F0A" fill={n<=value?"#FF9F0A":"none"}/>
        </button>
      ))}
    </div>
  );
}

// ── Review Modal (seeker writes a review for a matched shop) ─────────────────
function ReviewModal({ match, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [tags, setTags] = useState([]);
  const [busy, setBusy] = useState(false);
  const REVIEW_TAGS = ["教え方が丁寧","シフトの融通がきく","人間関係がいい","時給に納得",
                       "雰囲気が明るい","成長できる","相談しやすい","まかないがある"];

  const toggleTag = t => setTags(s=> s.includes(t)? s.filter(x=>x!==t):[...s,t]);

  async function submit() {
    if (rating===0) return;
    setBusy(true);
    const seekerName = await stGet("seeker_name");
    await addReview(match.managerId, {
      rating, text: text.trim(), tags,
      author: seekerName || "学生",
      shop: match.shop,
    });
    setBusy(false);
    onSubmitted && onSubmitted();
    onClose();
  }

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:600,
      background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:480,
        background:"#fff", borderTopLeftRadius:20, borderTopRightRadius:20,
        maxHeight:"88vh", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`,
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:16, fontWeight:700, color:T.text }}>クチコミを書く</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", padding:0 }}>
            <X size={22} color={T.sub}/>
          </button>
        </div>
        <div style={{ padding:"20px", overflowY:"auto" }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text }}>{match.shop}</div>
          <div style={{ fontSize:12, color:T.sub, marginBottom:18 }}>{match.managerName}さんの職場</div>

          {/* Star */}
          <div style={{ textAlign:"center", marginBottom:20 }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.sub, marginBottom:8 }}>総合評価</div>
            <div style={{ display:"flex", justifyContent:"center" }}>
              <StarRating value={rating} onChange={setRating} size={38}/>
            </div>
            <div style={{ fontSize:11, color:T.sub, marginTop:6, height:14 }}>
              {["","不満","やや不満","普通","満足","大満足"][rating]}
            </div>
          </div>

          {/* Tags */}
          <div style={{ marginBottom:18 }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.sub, marginBottom:8 }}>あてはまるもの（任意）</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {REVIEW_TAGS.map(t=>{
                const on = tags.includes(t);
                return (
                  <button key={t} onClick={()=>toggleTag(t)} style={{
                    padding:"6px 12px", borderRadius:20, cursor:"pointer",
                    border:`1.5px solid ${on?T.primary:T.border}`,
                    background:on?`${T.primary}12`:"#fff", color:on?T.primary:T.sub,
                    fontSize:11, fontWeight:600 }}>{t}</button>
                );
              })}
            </div>
          </div>

          {/* Text */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.sub, marginBottom:8 }}>コメント（任意）</div>
            <textarea value={text} onChange={e=>setText(e.target.value.slice(0,300))}
              placeholder="働いてみた感想を書いてください。これから応募する学生の参考になります。"
              rows={4}
              style={{ width:"100%", boxSizing:"border-box", padding:"11px 13px",
                border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13, color:T.text,
                background:"#fff", outline:"none", resize:"vertical", fontFamily:"inherit" }}/>
            <div style={{ fontSize:10, color:T.sub, textAlign:"right", marginTop:2 }}>{text.length}/300</div>
          </div>

          <button onClick={submit} disabled={rating===0||busy} style={{
            width:"100%", padding:"14px", background:T.primary, color:"#fff",
            border:"none", borderRadius:12, fontSize:14, fontWeight:700,
            cursor:(rating===0||busy)?"not-allowed":"pointer", opacity:(rating===0||busy)?0.5:1 }}>
            投稿する
          </button>
          <div style={{ fontSize:10, color:T.sub, textAlign:"center", marginTop:10, lineHeight:1.5 }}>
            クチコミは他の学生に公開されます。実名は表示されません。
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Peer Type Modal (a student who works there rates their manager) ─────────
function PeerTypeModal({ match, existing, onClose, onSubmitted }) {
  const [step, setStep] = useState(existing ? "intro" : "intro"); // intro | quiz | done
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  async function answer(choice) {
    const next = [...answers, choice];
    setAnswers(next);
    if (next.length < PEER_QUIZ.length) {
      setQIdx(i=>i+1);
      return;
    }
    setBusy(true);
    const r = await addPeerType(match.managerId, next);
    setResult(r);
    setBusy(false);
    setStep("done");
    onSubmitted && onSubmitted();
  }

  function restart() {
    setAnswers([]); setQIdx(0); setResult(null); setStep("quiz");
  }

  const q = PEER_QUIZ[qIdx];
  const ct = result ? (COACH[result.code] || {}) : {};

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:600,
      background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:480,
        background:"#fff", borderTopLeftRadius:20, borderTopRightRadius:20,
        maxHeight:"88vh", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`,
          display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:16, fontWeight:700, color:T.text }}>店長のタイプを評価</span>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", padding:0 }}>
            <X size={22} color={T.sub}/>
          </button>
        </div>

        <div style={{ padding:"20px", overflowY:"auto" }}>
          {step==="intro" && (
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:T.text }}>{match.shop}</div>
              <div style={{ fontSize:12, color:T.sub, marginBottom:18 }}>{match.managerName}さんについて答えます</div>

              {existing && (
                <div style={{ background:"#F2F2F7", borderRadius:12, padding:"12px 14px", marginBottom:16 }}>
                  <div style={{ fontSize:11, color:T.sub, marginBottom:4 }}>あなたの前回の回答</div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontFamily:"monospace", fontSize:13, fontWeight:800, color:T.primary }}>{existing.code}</span>
                    <span style={{ fontSize:12, color:T.text }}>{COACH[existing.code]?.name||""}</span>
                  </div>
                  <div style={{ fontSize:11, color:T.sub, marginTop:6 }}>
                    答え直すと、前回の回答は上書きされます。
                  </div>
                </div>
              )}

              <div style={{ background:"#FFF8E6", border:"1px solid #FFE3A3", borderRadius:12,
                padding:"13px 15px", marginBottom:18 }}>
                <div style={{ fontSize:12, fontWeight:700, color:"#B45309", marginBottom:6 }}>
                  実際に働いている人だけが答えられます
                </div>
                <div style={{ fontSize:11, color:"#8A6410", lineHeight:1.6 }}>
                  8問、約1分です。店長の自己申告タイプと並べて、他の学生に表示されます。<br/>
                  誰がどう答えたかは店長にも他の学生にも分かりません。平均だけが公開されます。
                </div>
              </div>

              <button onClick={()=>setStep("quiz")} style={{
                width:"100%", padding:"14px", background:T.primary, color:"#fff",
                border:"none", borderRadius:12, fontSize:14, fontWeight:700, cursor:"pointer" }}>
                {existing ? "答え直す →" : "評価をはじめる →"}
              </button>
            </div>
          )}

          {step==="quiz" && (
            <div>
              {/* Progress */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
                <span style={{ fontSize:11, fontWeight:700, color:T.primary }}>Q{qIdx+1} / {PEER_QUIZ.length}</span>
                <span style={{ fontSize:11, color:T.sub }}>{AXES[q.axis].label}</span>
              </div>
              <div style={{ height:4, background:"#F2F2F7", borderRadius:2, overflow:"hidden", marginBottom:20 }}>
                <div style={{ height:"100%", background:T.primary, borderRadius:2,
                  width:`${(qIdx/PEER_QUIZ.length)*100}%`, transition:"width 0.25s" }}/>
              </div>

              <div style={{ fontSize:15, fontWeight:700, color:T.text, lineHeight:1.6, marginBottom:18 }}>
                {q.q}
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {[["A",q.a],["B",q.b]].map(([key,label])=>(
                  <button key={key} onClick={()=>answer(key)} disabled={busy} style={{
                    textAlign:"left", padding:"14px 16px", borderRadius:12, cursor:busy?"wait":"pointer",
                    border:`1.5px solid ${T.border}`, background:"#fff", color:T.text,
                    fontSize:13, lineHeight:1.6, fontFamily:"inherit" }}>
                    {label}
                  </button>
                ))}
              </div>

              {qIdx>0 && (
                <button onClick={()=>{ setQIdx(i=>i-1); setAnswers(a=>a.slice(0,-1)); }}
                  style={{ marginTop:14, background:"none", border:"none", cursor:"pointer",
                    fontSize:12, color:T.sub, padding:0 }}>← 1つ戻る</button>
              )}
            </div>
          )}

          {step==="done" && result && (
            <div>
              <div style={{ textAlign:"center", marginBottom:16 }}>
                <div style={{ fontSize:28, marginBottom:6 }}>✅</div>
                <div style={{ fontSize:15, fontWeight:700, color:T.text }}>評価を送信しました</div>
                <div style={{ fontSize:12, color:T.sub, marginTop:4 }}>
                  あなたから見た{match.managerName}さんのタイプ
                </div>
              </div>
              <TypeCard code={result.code} values={result.values} ac={T.primary} bg="#FFF0EE"/>
              <div style={{ fontSize:12, color:T.sub, textAlign:"center", marginTop:10, lineHeight:1.6 }}>
                🏆 {ct.name||""}<br/>
                他の学生の回答と平均され、店長カードに表示されます。
              </div>
              <div style={{ display:"flex", gap:8, marginTop:18 }}>
                <button onClick={restart} style={{ flex:1, padding:"13px", background:"#F2F2F7",
                  color:T.sub, border:"none", borderRadius:12, fontSize:13, fontWeight:700, cursor:"pointer" }}>
                  答え直す
                </button>
                <button onClick={onClose} style={{ flex:2, padding:"13px", background:T.primary,
                  color:"#fff", border:"none", borderRadius:12, fontSize:13, fontWeight:700, cursor:"pointer" }}>
                  閉じる
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ══ MY PAGE ════════════════════════════════════════════════════════════════
function MyPage({ nav }) {
  const [profile, setProfile] = useState(null);
  const [likes, setLikes] = useState([]);
  const [allManagers, setAllManagers] = useState(SAMPLE);
  const [condition, setCondition] = useState([]);      // [{date, shopId, shopName, scores:[人間関係, シフト融通, 体力余裕], note}]
  const [checkShopId, setCheckShopId] = useState(null); // shop currently being checked
  const [checkScores, setCheckScores] = useState([null,null,null]);
  const [checkNote, setCheckNote] = useState("");
  const [checkDone, setCheckDone] = useState(false);
  const [settingUp, setSettingUp] = useState(false);
  const [matches, setMatches] = useState([]);
  const [chatMatch, setChatMatch] = useState(null);
  const [reviewMatch, setReviewMatch] = useState(null);
  const [reviewFlash, setReviewFlash] = useState(false);
  const [peerMatch, setPeerMatch] = useState(null);       // match being peer-rated
  const [myPeerByShop, setMyPeerByShop] = useState({});   // managerId -> my own rating
  const [peerFlash, setPeerFlash] = useState(false);
  const [unreadByShop, setUnreadByShop] = useState({});
  const [tab, setTab] = useState("matches");

  // Which matched shops has this student already rated?
  async function refreshMyPeerTypes(mts) {
    const map = {};
    for (const mt of (mts||matches)) {
      const mine = await getMyPeerType(mt.managerId);
      if (mine) map[mt.managerId] = mine;
    }
    setMyPeerByShop(map);
  }

  async function refreshUnread(mts) {
    const map = {};
    for (const mt of (mts||matches)) {
      map[mt.id] = await chatUnreadCount(mt, "seeker");
    }
    setUnreadByShop(map);
  }

  useEffect(()=>{
    (async()=>{
      const me = await getCurrentUser();
      const db = me ? await getSeekerProfile(me.user.id) : null;
      const p = (db && db.mbti_code) ? { code: db.mbti_code, values: db.mbti_values||[] }
                                      : await stGet("seeker_type");
      const sName=await stGet("seeker_name");
      if(p) setProfile({...p, name: db?.name || sName || ""});
      const l=await stGet("likes"); if(l) setLikes(l);
      // コンディションをSupabaseから読む（なければローカル）
      let cond = [];
      if (me) {
        try {
          const rows = await getConditions(me.user.id);
          cond = (rows||[]).map(r=>({
            date: r.created_at, shopId: r.manager_id, shopName: "",
            scores: r.scores||[], note: r.note||"",
          }));
        } catch(e) { console.log("getConditions:", e.message); }
      }
      const localCond = (await stGet("condition_history")) || [];
      const c = [...cond, ...localCond];
      if(c) setCondition(c);
      let mt = [];
      if (me) {
        try {
          const { data: rows } = await supabase
            .from("matches").select("*, managers(name, shop, mbti_code)")
            .eq("seeker_id", me.user.id);
          mt = (rows||[]).map(r => ({
            id: r.id, managerId: r.manager_id,
            managerName: r.managers?.name || "店長",
            shop: r.managers?.shop || "店舗",
            seekerEmail: me.user.email,
            code: r.managers?.mbti_code || "",
            compat: r.compat || 75,
            matchedAt: r.created_at,
          }));
        } catch(e) { console.log("read matches:", e.message); }
      }
      const localMt = (await stGet("matches")) || [];
      mt = [...mt, ...localMt];
      if(mt){ setMatches(mt); await refreshUnread(mt); await refreshMyPeerTypes(mt); }
      const rawM = await getAllManagers();
      const submitted = rawM.map(mm=>({
        id: mm.id, name: mm.name, shop: mm.shop, mbti: { code: mm.mbti_code, values: mm.mbti_values||[] },
      }));
      setAllManagers([...SAMPLE,...submitted]);
    })();
  },[]);

  // Shops the seeker is "working at" = matched shops
  const workplaces = matches.map(mt=>({ id:mt.managerId, name:mt.shop }));

  // Last check date per shop
  function lastCheckFor(shopId) {
    const entries = condition.filter(c=>c.shopId===shopId);
    return entries.length ? new Date(entries[0].date) : null;
  }
  function daysSinceFor(shopId) {
    const lc = lastCheckFor(shopId);
    return lc ? Math.floor((Date.now()-lc.getTime())/86400000) : null;
  }
  function isDueFor(shopId) {
    const ds = daysSinceFor(shopId);
    return ds===null || ds>=14;
  }
  // Any matched shop due for a check?
  const dueShops = workplaces.filter(w=>isDueFor(w.id));
  const checkDue = dueShops.length > 0;

  function startCheck(shopId) {
    setCheckShopId(shopId);
    setCheckScores([null,null,null]);
    setCheckNote("");
    setCheckDone(false);
    setTab("condition");
  }

  async function submitCheck() {
    if (checkScores.some(s=>s===null)) return;
    const shop = workplaces.find(w=>w.id===checkShopId);
    const entry = {
      date: new Date().toISOString(),
      shopId: checkShopId,
      shopName: shop?.name || "職場",
      scores: checkScores.slice(),
      note: checkNote.trim(),
    };
    // Supabaseのconditionsテーブルにも保存
    const me = await getCurrentUser();
    if (me && checkShopId && !String(checkShopId).startsWith("s")) {
      try {
        await addCondition(me.user.id, checkShopId, checkScores.slice(), checkNote.trim());
      } catch(e) { console.log("addCondition:", e.message); }
    }
    const next = [entry, ...condition].slice(0,40);
    setCondition(next);
    await stSet("condition_history", next);
    setCheckDone(true);
  }

  async function handleProfileSave(answers) {
    const result = calcType(answers);
    await stSet("seeker_type", result);
    // 名前はプロフィールで入力したものを使う（診断では聞かない）
    let name = (await stGet("seeker_name")) || "";
    // Supabaseの seekers に診断結果も保存（既存プロフィールに追記する形）
    const me = await getCurrentUser();
    if (me) {
      const existing = await getSeekerProfile(me.user.id);
      name = existing?.name || name;
      await saveSeekerProfile(me.user.id, {
        name: existing?.name || name || null,
        university: existing?.university, year: existing?.year, faculty: existing?.faculty,
        bio: existing?.bio,
        desiredGenres: existing?.desired_genres||[], desiredAreas: existing?.desired_areas||[],
        desiredPayMin: existing?.desired_pay ? String(existing.desired_pay) : "",
        desiredDays: existing?.desired_days||[], prTags: existing?.pr_tags||[],
        seeking: existing?.seeking ?? true,
        mbtiCode: result.code, mbtiValues: result.values,
        realMbti: existing?.real_mbti || "",
      });
    }
    setProfile({ name, ...result });
    setSettingUp(false);
  }

  const likedManagers = allManagers.filter(m=>likes.includes(m.id));

  if (settingUp) return <SeekerSetup onSave={handleProfileSave} onBack={()=>setSettingUp(false)}/>;

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:80 }}>
      <TopBar title="マイページ"/>

      {/* Condition-check reminder banner */}
      {checkDue && (
        <div onClick={()=>setTab("condition")} style={{ margin:"12px 14px 0", cursor:"pointer",
          background:`linear-gradient(135deg, ${T.primary}, #FF7A6E)`, borderRadius:14,
          padding:"14px 16px", display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:38, height:38, borderRadius:"50%", background:"rgba(255,255,255,0.25)",
            display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Bell size={19} color="#fff"/>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:"#fff" }}>コンディションチェックの時期です</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.85)", marginTop:1 }}>
              {dueShops.length}件の職場で入力できます（各30秒）
            </div>
          </div>
          <ChevronRight size={20} color="rgba(255,255,255,0.9)"/>
        </div>
      )}

      {/* Profile header */}
      <div style={{ background:"#fff", padding:"20px", borderBottom:`1px solid ${T.border}`, marginBottom:12 }}>
        {profile ? (
          <div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
              <div>
                <div style={{ fontSize:18, fontWeight:700, color:T.text }}>{profile.name||"あなた"}さん</div>
                <div style={{ fontSize:12, color:T.sub, marginTop:2 }}>一橋大生</div>
              </div>
              <button onClick={()=>setSettingUp(true)} style={{ background:"#F2F2F7", border:"none",
                borderRadius:20, padding:"7px 14px", fontSize:12, fontWeight:600, cursor:"pointer", color:T.sub }}>
                再診断
              </button>
            </div>
            <TypeCard code={profile.code} values={profile.values} ac={T.primary} bg="#FFF0EE"/>
          </div>
        ) : (
          <div style={{ textAlign:"center", padding:"8px 0" }}>
            <div style={{ fontSize:14, fontWeight:600, color:T.text, marginBottom:4 }}>まず診断してみよう</div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:14 }}>
              8問の質問であなたに合う店長タイプがわかります
            </div>
            <Btn label="診断スタート →" onClick={()=>setSettingUp(true)} variant="primary"/>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ background:"#fff", display:"flex", borderBottom:`1px solid ${T.border}`,
        position:"sticky", top:56, zIndex:98, marginBottom:12 }}>
        {[["matches",`マッチ (${matches.length})`],["likes",`LIKE (${likedManagers.length})`],["condition","コンディション"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ flex:1, padding:"12px 0",
            border:"none", background:"none", cursor:"pointer", fontSize:12, fontWeight:700,
            color:tab===k?T.primary:T.sub, borderBottom:`2px solid ${tab===k?T.primary:"transparent"}` }}>{l}</button>
        ))}
      </div>

      {/* ── LIKE 一覧 ── */}
      {tab==="matches" && (
        <div style={{ padding:"0 14px" }}>
          {matches.length === 0 ? (
            <div style={{ textAlign:"center", padding:"48px 20px", color:T.sub }}>
              <div style={{ fontSize:36, marginBottom:12 }}>💘</div>
              <div style={{ fontSize:14, fontWeight:600, marginBottom:6 }}>まだマッチがありません</div>
              <div style={{ fontSize:12, marginBottom:16 }}>気になる店長にLIKEを送ってみよう。<br/>相手もLIKEを返すとマッチ成立です。</div>
              <Btn label="店長を探す" onClick={()=>nav("search")} variant="primary" size="sm"/>
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {matches.map(mt=>{
                const m = allManagers.find(x=>x.id===mt.managerId) || {};
                const ct = COACH[mt.code] || {};
                return (
                  <div key={mt.id} style={{ background:"#fff", borderRadius:16,
                    border:`1px solid ${T.border}`, overflow:"hidden" }}>
                    <div style={{ display:"flex", gap:12, padding:"14px", alignItems:"center" }}>
                      <div style={{ width:56, height:56, borderRadius:"50%", overflow:"hidden",
                        background:m.bg||"#F2F2F7", flexShrink:0 }}>
                        {m.id ? <Avatar m={m} size={56} round={true}/> :
                          <div style={{ width:56, height:56, display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:20 }}>🏪</div>}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:15, fontWeight:700, color:T.text }}>{mt.managerName}</div>
                        <div style={{ fontSize:11, color:T.sub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{mt.shop}</div>
                        <div style={{ display:"flex", gap:6, alignItems:"center", marginTop:4 }}>
                          <span style={{ fontFamily:"monospace", fontSize:10, fontWeight:700, color:m.ac||T.primary }}>{mt.code}</span>
                          <span style={{ fontSize:10, color:T.sub }}>{ct.name}</span>
                        </div>
                      </div>
                      <div style={{ textAlign:"center", flexShrink:0 }}>
                        <div style={{ fontSize:16, fontWeight:800, color:mt.compat>=80?T.like:"#FF9F0A" }}>{mt.compat}%</div>
                        <div style={{ fontSize:9, color:T.sub }}>相性</div>
                      </div>
                    </div>
                    <div style={{ borderTop:`1px solid ${T.border}`, display:"flex" }}>
                      <button onClick={()=>setChatMatch(mt)}
                        style={{ flex:1, padding:"11px", border:"none", background:"none",
                        cursor:"pointer", fontSize:12, fontWeight:700, color:T.primary,
                        display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                        メッセージを送る
                        {unreadByShop[mt.id]>0 && (
                          <span style={{ minWidth:18, height:18, borderRadius:9, background:T.primary,
                            color:"#fff", fontSize:10, fontWeight:800, lineHeight:"18px",
                            textAlign:"center", padding:"0 5px", boxSizing:"border-box" }}>
                            {unreadByShop[mt.id]}
                          </span>
                        )}
                      </button>
                      <button onClick={()=>setReviewMatch(mt)}
                        style={{ flex:1, padding:"11px", border:"none", background:"none",
                        borderLeft:`1px solid ${T.border}`,
                        cursor:"pointer", fontSize:12, fontWeight:700, color:"#FF9F0A",
                        display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                        <Star size={14} color="#FF9F0A"/> クチコミを書く
                      </button>
                    </div>
                    {/* Peer assessment: students who work here rate the manager's type */}
                    <button onClick={()=>setPeerMatch(mt)}
                      style={{ width:"100%", padding:"11px", border:"none",
                        borderTop:`1px solid ${T.border}`, cursor:"pointer",
                        background: myPeerByShop[mt.managerId] ? "#FAFAFA" : "none",
                        fontSize:12, fontWeight:700,
                        color: myPeerByShop[mt.managerId] ? T.sub : T.text,
                        display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                      🧭 {myPeerByShop[mt.managerId]
                            ? `店長タイプを評価済み（${myPeerByShop[mt.managerId].code}）`
                            : "店長のタイプを評価する"}
                    </button>
                  </div>
                );
              })}
              <div style={{ fontSize:10, color:T.sub, textAlign:"center", marginTop:4, lineHeight:1.5 }}>
                マッチ時に登録メールアドレスへ通知が送信されます
              </div>
            </div>
          )}
        </div>
      )}

      {tab==="likes" && (
        <div style={{ padding:"0 14px" }}>
          {likedManagers.length === 0 ? (
            <div style={{ textAlign:"center", padding:"48px 20px", color:T.sub }}>
              <Heart size={36} color="#E0E0E0" style={{ marginBottom:12 }}/>
              <div style={{ fontSize:14, fontWeight:600, marginBottom:6 }}>まだLIKEがありません</div>
              <div style={{ fontSize:12, marginBottom:16 }}>スワイプして気になる店長を探してみよう</div>
              <Btn label="店長を探す" onClick={()=>nav("search")} variant="primary" size="sm"/>
            </div>
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              {likedManagers.map(m=>{
                const compat = profile ? compatScore(profile.values, m.mbti.values) : (m.compat||75);
                return (
                  <div key={m.id} style={{ background:"#fff", borderRadius:14, overflow:"hidden",
                    border:`1px solid ${T.border}` }}>
                    <div style={{ height:90, background:m.bg, display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
                      <Avatar m={m} size={64} round={true}/>
                      <div style={{ position:"absolute", top:6, right:6 }}>
                        <CompatCircle value={compat} size={36}/>
                      </div>
                    </div>
                    <div style={{ padding:"8px 10px" }}>
                      <div style={{ fontSize:12, fontWeight:700, color:T.text }}>{m.name}</div>
                      <div style={{ fontSize:10, color:T.sub, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{m.shop}</div>
                      <div style={{ fontSize:9, fontFamily:"monospace", fontWeight:700, color:m.ac, marginTop:4 }}>{m.mbti.code}</div>
                      <div style={{ fontSize:9, color:T.sub, lineHeight:1.4, marginTop:2 }}>{COACH[m.mbti.code]?.name||""}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Condition ── */}
      {tab==="condition" && (
        <div style={{ padding:"0 14px" }}>
          {workplaces.length === 0 ? (
            <div style={{ textAlign:"center", padding:"48px 20px", color:T.sub }}>
              <div style={{ fontSize:36, marginBottom:12 }}>🏪</div>
              <div style={{ fontSize:14, fontWeight:600, marginBottom:6 }}>まだ勤務先がありません</div>
              <div style={{ fontSize:12, marginBottom:16 }}>店長とマッチして働き始めると、<br/>職場ごとにコンディションを記録できます</div>
              <Btn label="店長を探す" onClick={()=>nav("search")} variant="primary" size="sm"/>
            </div>
          ) : checkShopId !== null ? (
            /* ── Active check flow for a selected shop ── */
            <div style={{ background:"#fff", borderRadius:16, padding:"18px 16px",
              border:`1px solid ${T.border}`, marginBottom:14 }}>
              {checkDone ? (
                <div style={{ textAlign:"center", padding:"12px 0" }}>
                  <div style={{ fontSize:44, marginBottom:8 }}>✅</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.text }}>記録しました！</div>
                  <div style={{ fontSize:11, color:T.sub, marginTop:4 }}>
                    {workplaces.find(w=>w.id===checkShopId)?.name}・次回は約2週間後
                  </div>
                  <button onClick={()=>{ setCheckShopId(null); setCheckDone(false); }}
                    style={{ marginTop:14, background:T.primary, color:"#fff", border:"none",
                      borderRadius:20, padding:"9px 20px", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                    完了
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                    <button onClick={()=>setCheckShopId(null)} style={{ background:"none", border:"none",
                      cursor:"pointer", padding:0, display:"flex" }}>
                      <ChevronLeft size={18} color={T.sub}/>
                    </button>
                    <div style={{ fontSize:14, fontWeight:700, color:T.text }}>
                      {workplaces.find(w=>w.id===checkShopId)?.name}
                    </div>
                  </div>
                  <div style={{ fontSize:12, color:T.sub, marginBottom:18, paddingLeft:26 }}>3問だけ答えてください</div>

                  {CONDITION_QUESTIONS.map((q,qi)=>(
                    <div key={q.key} style={{ marginBottom:20 }}>
                      <div style={{ fontSize:13, fontWeight:600, color:T.text }}>Q{qi+1}. {q.label}</div>
                      <div style={{ fontSize:11, color:T.sub, marginBottom:10 }}>{q.hint}</div>
                      <div style={{ display:"flex", justifyContent:"space-around" }}>
                        {EMOJIS.map((e,i)=>(
                          <button key={i} onClick={()=>setCheckScores(s=>{ const n=s.slice(); n[qi]=i+1; return n; })}
                            title={["つらい","まあまあ","普通","いい感じ","最高！"][i]}
                            style={{ background: checkScores[qi]===i+1 ? `${T.primary}15`:"none",
                              border: checkScores[qi]===i+1 ? `2px solid ${T.primary}`:"2px solid transparent",
                              cursor:"pointer", fontSize:28, padding:"4px 6px", borderRadius:12,
                              transform: checkScores[qi]===i+1 ? "scale(1.1)":"scale(1)", transition:"all 0.1s" }}>
                            {e}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Free-text note */}
                  <div style={{ marginBottom:18 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:T.text }}>ひとこと（任意）</div>
                    <div style={{ fontSize:11, color:T.sub, marginBottom:10 }}>最近の様子や気になることがあれば</div>
                    <textarea value={checkNote} onChange={e=>setCheckNote(e.target.value.slice(0,200))}
                      placeholder="例：シフトが少し多くて疲れ気味。でも先輩が優しくて続けられそう。"
                      rows={3}
                      style={{ width:"100%", boxSizing:"border-box", padding:"11px 13px",
                        border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13, color:T.text,
                        background:"#fff", outline:"none", resize:"vertical", fontFamily:"inherit" }}/>
                    <div style={{ fontSize:10, color:T.sub, textAlign:"right", marginTop:2 }}>{checkNote.length}/200</div>
                  </div>

                  <button onClick={submitCheck} disabled={checkScores.some(s=>s===null)}
                    style={{ width:"100%", padding:"14px", background:T.primary, color:"#fff",
                      border:"none", borderRadius:12, fontSize:14, fontWeight:700,
                      cursor:checkScores.some(s=>s===null)?"not-allowed":"pointer",
                      opacity:checkScores.some(s=>s===null)?0.5:1 }}>
                    記録する
                  </button>
                </>
              )}
            </div>
          ) : (
            /* ── Shop selector: pick which workplace to check ── */
            <div style={{ background:"#fff", borderRadius:16, padding:"18px 16px",
              border:`1px solid ${T.border}`, marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:4 }}>コンディションチェック</div>
              <div style={{ fontSize:12, color:T.sub, marginBottom:16 }}>職場を選んで記録してください</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {workplaces.map(w=>{
                  const due = isDueFor(w.id);
                  const ds = daysSinceFor(w.id);
                  const m = allManagers.find(x=>x.id===w.id);
                  return (
                    <button key={w.id} onClick={()=>startCheck(w.id)} style={{
                      display:"flex", alignItems:"center", gap:12, textAlign:"left",
                      border:`1px solid ${due?T.primary:T.border}`, borderRadius:14,
                      padding:"12px 14px", cursor:"pointer",
                      background: due?`${T.primary}08`:"#fff" }}>
                      <div style={{ width:42, height:42, borderRadius:"50%", overflow:"hidden",
                        background:m?.bg||"#F2F2F7", flexShrink:0 }}>
                        {m ? <Avatar m={m} size={42} round={true}/> :
                          <div style={{ width:42, height:42, display:"flex", alignItems:"center",
                            justifyContent:"center", fontSize:18 }}>🏪</div>}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:13, fontWeight:600, color:T.text, overflow:"hidden",
                          textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{w.name}</div>
                        <div style={{ fontSize:11, color:due?T.primary:T.sub, marginTop:1 }}>
                          {ds===null ? "未記録・チェックしましょう"
                            : due ? `前回から${ds}日・チェックの時期です`
                            : `前回から${ds}日・あと約${14-ds}日`}
                        </div>
                      </div>
                      {due
                        ? <span style={{ fontSize:9, fontWeight:700, color:"#fff", background:T.primary,
                            borderRadius:20, padding:"3px 9px", flexShrink:0 }}>要記録</span>
                        : <Check size={16} color={T.like} style={{ flexShrink:0 }}/>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* History per shop */}
          {condition.length > 0 && checkShopId===null && (
            <div style={{ background:"#fff", borderRadius:16, padding:"18px 16px",
              border:`1px solid ${T.border}` }}>
              <div style={{ fontSize:13, fontWeight:700, color:T.text, marginBottom:8 }}>記録履歴</div>
              <div style={{ display:"flex", flexDirection:"column" }}>
                {condition.slice(0,8).map((c,i)=>{
                  const vals = (c.scores||[]).filter(v=>typeof v==="number");
                  const avg = vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : 3;
                  return (
                    <div key={i} style={{ padding:"10px 0",
                      borderBottom:i<Math.min(condition.length,8)-1?`1px solid ${T.border}`:"none" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <span style={{ fontSize:20 }}>{EMOJIS[Math.round(avg)-1]}</span>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:11, fontWeight:600, color:T.text, overflow:"hidden",
                            textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{c.shopName}</div>
                          <div style={{ display:"flex", gap:8, marginTop:3 }}>
                            {c.scores.map((s,si)=>(
                              <div key={si} style={{ flex:1 }}>
                                <div style={{ fontSize:8, color:T.sub, marginBottom:2 }}>{CONDITION_QUESTIONS[si]?.short || ""}</div>
                                <div style={{ height:3, background:"#F2F2F7", borderRadius:2, overflow:"hidden" }}>
                                  <div style={{ height:"100%", borderRadius:2, width:`${s*20}%`,
                                    background:s>=4?T.like:s>=3?"#FF9F0A":T.pass }}/>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <span style={{ fontSize:10, color:T.sub, flexShrink:0 }}>
                          {new Date(c.date).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})}
                        </span>
                      </div>
                      {c.note && (
                        <div style={{ marginTop:7, marginLeft:30, background:"#F7F7F7", borderRadius:8,
                          padding:"7px 10px", fontSize:11, color:"#555", lineHeight:1.5 }}>
                          💬 {c.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {chatMatch && (
        <ChatModal match={chatMatch} viewerRole="seeker" onClose={()=>{ setChatMatch(null); refreshUnread(); }}/>
      )}

      {reviewMatch && (
        <ReviewModal match={reviewMatch} onClose={()=>setReviewMatch(null)}
          onSubmitted={()=>{ setReviewFlash(true); setTimeout(()=>setReviewFlash(false), 2500); }}/>
      )}

      {peerMatch && (
        <PeerTypeModal match={peerMatch} existing={myPeerByShop[peerMatch.managerId]}
          onClose={()=>setPeerMatch(null)}
          onSubmitted={()=>{
            refreshMyPeerTypes();
            setPeerFlash(true); setTimeout(()=>setPeerFlash(false), 2500);
          }}/>
      )}

      {reviewFlash && (
        <div style={{ position:"fixed", bottom:90, left:"50%", transform:"translateX(-50%)",
          background:T.text, color:"#fff", borderRadius:24, padding:"10px 20px",
          fontSize:13, fontWeight:600, zIndex:400, whiteSpace:"nowrap",
          boxShadow:"0 4px 16px rgba(0,0,0,0.2)" }}>
          ⭐ クチコミを投稿しました
        </div>
      )}

      {peerFlash && (
        <div style={{ position:"fixed", bottom:90, left:"50%", transform:"translateX(-50%)",
          background:T.text, color:"#fff", borderRadius:24, padding:"10px 20px",
          fontSize:13, fontWeight:600, zIndex:400, whiteSpace:"nowrap",
          boxShadow:"0 4px 16px rgba(0,0,0,0.2)" }}>
          🧭 店長タイプの評価を送信しました
        </div>
      )}
    </div>
  );
}

// ── Seeker Setup (onboarding quiz) ──────────────────────────────────────────
function SeekerSetup({ onSave, onBack }) {
  const [step, setStep] = useState("name");
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  function handleAnswer(ans) {
    const next=[...answers]; next[qIdx]=ans; setAnswers(next);
    if(qIdx<7) setQIdx(qIdx+1);
    else { const r=calcType(next); setResult(r); setStep("result"); }
  }

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      <TopBar title="あなたの診断" onBack={step==="name"?onBack:step==="quiz"&&qIdx===0?()=>setStep("name"):step==="quiz"?()=>setQIdx(q=>q-1):()=>setStep("quiz")}/>

      <div style={{ padding:"20px" }}>
        {step==="name" && (
          <div>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>バイト価値観診断</div>
            <div style={{ fontSize:13, color:T.sub, marginBottom:20, lineHeight:1.6 }}>
              8問の診断で、あなたに合う店長タイプがわかります。<br/>直感で選んでください。1〜2分で終わります。
            </div>
            <Btn label="診断スタート →" onClick={()=>setStep("quiz")} full/>
          </div>
        )}

        {step==="quiz" && (
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
              <div style={{ fontSize:16, fontWeight:700, color:T.text }}>バイト価値観診断</div>
              <span style={{ fontSize:12, color:T.sub }}>{qIdx+1}/8</span>
            </div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:16 }}>直感で選んでください</div>
            <div style={{ display:"flex", gap:4, marginBottom:20 }}>
              {QUIZ.map((_,i)=>(
                <div key={i} style={{ flex:1, height:4, borderRadius:2,
                  background:i<answers.length?T.like:i===qIdx?T.primary:"#E0E0E0", transition:"all 0.3s" }}/>
              ))}
            </div>
            <div style={{ background:"#fff", borderRadius:16, padding:"24px 20px", border:`1px solid ${T.border}`, marginBottom:16 }}>
              <div style={{ fontSize:11, fontWeight:600, color:T.primary, marginBottom:10 }}>{AXES[QUIZ[qIdx].axis].label}</div>
              <div style={{ fontSize:15, fontWeight:600, color:T.text, lineHeight:1.5, marginBottom:24 }}>{QUIZ[qIdx].q}</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {["a","b"].map(side=>(
                  <button key={side} onClick={()=>handleAnswer(side.toUpperCase())} style={{
                    background:"#F7F7F7", border:`1.5px solid ${T.border}`, borderRadius:12,
                    padding:"14px 16px", cursor:"pointer", textAlign:"left",
                    display:"flex", alignItems:"flex-start", gap:10 }}>
                    <span style={{ fontSize:11, fontWeight:800, color:T.primary, flexShrink:0,
                      width:20, height:20, borderRadius:"50%", background:`${T.primary}15`,
                      display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {side.toUpperCase()}
                    </span>
                    <span style={{ fontSize:13, color:T.text, lineHeight:1.55 }}>{QUIZ[qIdx][side]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step==="result" && result && (
          <div>
            <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>診断結果</div>
            <div style={{ fontSize:12, color:T.sub, marginBottom:20 }}>あなたに合う店長タイプはこちらです</div>
            <TypeCard code={result.code} values={result.values} ac={T.primary} bg="#FFF0EE"/>
            <div style={{ marginTop:20, display:"flex", flexDirection:"column", gap:10 }}>
              <Btn label="マイページに保存する" onClick={()=>onSave(answers)} full variant="primary"/>
              <Btn label="もう一度診断する" onClick={()=>{ setQIdx(0); setAnswers([]); setResult(null); setStep("quiz"); }} full variant="ghost"/>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ══ SEEKER PROFILE PAGE ══════════════════════════════════════════════════════
function SeekerProfilePage({ nav }) {
  const DAYS = ["月","火","水","木","金","土","日"];
  const TAGS = ["接客が好き","笑顔には自信あり","まじめに取り組む","素直に吸収できる",
                "体力には自信あり","チームワーク重視","未経験スタート","落ち着いて対応できる"];

  const empty = {
    name:"", email:"", university:"一橋大学", year:"", faculty:"", bio:"",
    desiredGenres:[], desiredAreas:[], desiredPayMin:"", desiredDays:[], prTags:[],
    seeking:true, // バイトを探し中かどうか
    mbtiCode:"", mbtiValues:[],
    realMbti:"", // 一般的なMBTI（自己申告・任意）
  };
  const [profile, setProfile] = useState(empty);
  const [editing, setEditing] = useState(false);
  const [flash, setFlash] = useState(false);
  const [firstVisit, setFirstVisit] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(()=>{ (async()=>{ try { setUnread(await getUnreadCount()); } catch {} })(); },[]);

  useEffect(()=>{
    (async()=>{
      const me = await getCurrentUser();
      const dbProfile = me ? await getSeekerProfile(me.user.id) : null;
      const raw = dbProfile ? {
        name: dbProfile.name, university: dbProfile.university, year: dbProfile.year,
        faculty: dbProfile.faculty, bio: dbProfile.bio,
        desiredGenres: dbProfile.desired_genres||[], desiredAreas: dbProfile.desired_areas||[],
        desiredPayMin: dbProfile.desired_pay ? String(dbProfile.desired_pay) : "",
        desiredDays: dbProfile.desired_days||[], prTags: dbProfile.pr_tags||[],
        seeking: dbProfile.seeking, email: me.user.email,
        mbtiCode: dbProfile.mbti_code, mbtiValues: dbProfile.mbti_values||[],
        realMbti: dbProfile.real_mbti || "",
      } : await stGet("seeker_full_profile");
      // A freshly created seekers row has only the id, so most columns come back
      // null. Drop them so the defaults in `empty` stay (null.length crashed the form).
      const p = raw ? Object.fromEntries(Object.entries(raw).filter(([,v])=>v!=null)) : null;
      const t = await stGet("seeker_type");
      const n = await stGet("seeker_name");
      const sessionEmail = await stGet("seeker_email");
      if(p) {
        setProfile({...empty,...p,
          name: p.name || n || "",
          email: p.email || sessionEmail || "",
          mbtiCode: p.mbtiCode||t?.code||"",
          mbtiValues: (p.mbtiValues||[]).length ? p.mbtiValues : (t?.values||[]),
        });
        // Signed up but never filled anything in → open the form right away
        if (!p.name) { setFirstVisit(true); setEditing(true); }
      } else {
        setProfile(prev=>({...prev, name:n||"", email:sessionEmail||"",
          mbtiCode:t?.code||"", mbtiValues:t?.values||[] }));
        setFirstVisit(true);
        setEditing(true);
      }
    })();
  },[]);

  const setP = (k,v) => setProfile(p=>({...p,[k]:v}));
  const toggleArr = (k,v) => setProfile(p=>({
    ...p, [k]: (p[k]||[]).includes(v)?(p[k]||[]).filter(x=>x!==v):[...(p[k]||[]),v]
  }));

  const [saving, setSaving] = useState(false);
  async function save() {
    if (saving) return;
    setSaving(true);
    try {
      const me = await getCurrentUser();
      if (!me) { alert("ログインが切れています。もう一度ログインしてください。"); return; }
      await saveSeekerProfile(me.user.id, profile);
    } catch (e) {
      console.log("save profile:", e?.message);
      alert("保存できませんでした。通信状況を確認して、もう一度お試しください。");
      return;
    } finally {
      setSaving(false);
    }
    await stSet("seeker_full_profile", profile);
    await stSet("seeker_name", profile.name);
    await stSet("seeker_email", profile.email);
    setEditing(false);
    setFlash(true);
    setTimeout(()=>setFlash(false), 2000);
  }

  // Profile completeness checklist (each item = one step toward 100%)
  const checklist = [
    { key:"name",     label:"名前",         done: !!profile.name },
    { key:"faculty",  label:"学年・学部",    done: !!(profile.year && profile.faculty) },
    { key:"type",     label:"タイプ診断",    done: !!profile.mbtiCode },
    { key:"desired",  label:"希望条件",      done: (profile.desiredGenres||[]).length>0 || (profile.desiredAreas||[]).length>0 },
    { key:"pay",      label:"希望時給",      done: !!profile.desiredPayMin },
    { key:"tags",     label:"自己PRタグ",    done: (profile.prTags||[]).length>0 },
  ];
  const doneCount = checklist.filter(c=>c.done).length;
  const completion = Math.round((doneCount/checklist.length)*100);
  const nextTodo = checklist.find(c=>!c.done);
  const meterColor = completion>=100 ? T.like : completion>=60 ? "#FF9F0A" : T.primary;

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:80 }}>
      <div style={{ background:"#fff", padding:"14px 20px", borderBottom:`1px solid ${T.border}`,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        position:"sticky", top:0, zIndex:100 }}>
        <span style={{ fontSize:16, fontWeight:700, color:T.text }}>プロフィール</span>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          {flash && <span style={{ fontSize:12, color:T.like, fontWeight:600 }}>✓ 保存しました</span>}
          {editing
            ? <button onClick={save} style={{ background:T.primary, color:"#fff", border:"none",
                borderRadius:20, padding:"7px 16px", fontSize:12, fontWeight:700, cursor:"pointer",
                opacity:saving?0.6:1 }}>{saving ? "保存中…" : "保存"}</button>
            : <button onClick={()=>setEditing(true)} style={{ background:"#F2F2F7", color:T.sub, border:"none",
                borderRadius:20, padding:"7px 14px", fontSize:12, fontWeight:600, cursor:"pointer" }}>編集</button>
          }
        </div>
      </div>

      <div style={{ padding:"20px" }}>
        {/* Welcome banner for new signups */}
        {firstVisit && (
          <div style={{ background:`linear-gradient(135deg, ${T.primary}, #FF7A6E)`, borderRadius:16,
            padding:"16px 18px", marginBottom:16 }}>
            <div style={{ fontSize:15, fontWeight:800, color:"#fff", marginBottom:4 }}>
              🎉 会員登録が完了しました！
            </div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,0.9)", lineHeight:1.6 }}>
              まずプロフィールを入力しましょう。希望条件やタイプ診断を設定すると、相性のいい店長が見つかりやすくなります。
            </div>
          </div>
        )}

        {/* Profile completion meter */}
        <div style={{ background:"#fff", borderRadius:16, padding:"16px 18px",
          border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
            <span style={{ fontSize:13, fontWeight:700, color:T.text }}>プロフィール充実度</span>
            <span style={{ fontSize:16, fontWeight:800, color:meterColor }}>{completion}%</span>
          </div>
          <div style={{ height:8, background:"#F2F2F7", borderRadius:4, overflow:"hidden" }}>
            <div style={{ height:"100%", borderRadius:4, width:`${completion}%`,
              background:meterColor, transition:"width 0.4s" }}/>
          </div>
          {completion<100 ? (
            <div style={{ fontSize:11, color:T.sub, marginTop:10, lineHeight:1.6 }}>
              あと{checklist.length-doneCount}項目で完成。
              {nextTodo && <>次は<span style={{ color:meterColor, fontWeight:700 }}>「{nextTodo.label}」</span>を入力しましょう。</>}
              {!editing && (
                <button onClick={()=>setEditing(true)} style={{ background:"none", border:"none",
                  cursor:"pointer", color:T.primary, fontWeight:700, fontSize:11, padding:0, marginLeft:4 }}>
                  編集する
                </button>
              )}
            </div>
          ) : (
            <div style={{ fontSize:11, color:T.like, marginTop:10, fontWeight:600 }}>
              ✓ プロフィールが完成しています！マッチ率が上がります。
            </div>
          )}
          {/* Checklist chips */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:12 }}>
            {checklist.map(c=>(
              <span key={c.key} style={{ fontSize:10, fontWeight:600, padding:"4px 10px", borderRadius:20,
                display:"flex", alignItems:"center", gap:4,
                background: c.done?`${T.like}12`:"#F2F2F7", color: c.done?T.like:T.sub }}>
                {c.done ? <Check size={11} color={T.like}/> : <span style={{ width:11 }}/>}
                {c.label}
              </span>
            ))}
          </div>
        </div>

        {/* ── Header card ── */}
        <div style={{ background:"#fff", borderRadius:16, padding:"20px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"flex-start", gap:14, marginBottom:14 }}>
            <div style={{ width:72, height:72, borderRadius:"50%", background:T.primary, flexShrink:0,
              display:"flex", alignItems:"center", justifyContent:"center",
              color:"#fff", fontSize:28, fontWeight:700 }}>
              {profile.name?profile.name.slice(0,1):"?"}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              {editing ? (
                <input value={profile.name} onChange={e=>setP("name",e.target.value)} placeholder="名前を入力"
                  style={{ width:"100%", boxSizing:"border-box", border:`1.5px solid ${T.border}`, borderRadius:10,
                    padding:"9px 12px", fontSize:15, fontWeight:700, outline:"none",
                    fontFamily:"inherit", color:T.text, marginBottom:8 }}/>
              ) : (
                <div style={{ fontSize:18, fontWeight:700, color:T.text, marginBottom:4 }}>
                  {profile.name||"名前未設定"}
                </div>
              )}
              {editing ? (
                <div style={{ display:"flex", gap:6 }}>
                  <select value={profile.year} onChange={e=>setP("year",e.target.value)}
                    style={{ flex:1, padding:"8px 10px", border:`1.5px solid ${T.border}`,
                      borderRadius:10, fontSize:12, outline:"none", fontFamily:"inherit",
                      background:"#fff", color:profile.year?T.text:T.sub }}>
                    <option value="">学年</option>
                    {["1年","2年","3年","4年","M1","M2"].map(y=><option key={y} value={y}>{y}</option>)}
                  </select>
                  <input value={profile.faculty} onChange={e=>setP("faculty",e.target.value)}
                    placeholder="商学部"
                    style={{ flex:2, padding:"8px 10px", border:`1.5px solid ${T.border}`,
                      borderRadius:10, fontSize:12, outline:"none", fontFamily:"inherit" }}/>
                </div>
              ) : (
                <div style={{ fontSize:12, color:T.sub }}>
                  {[profile.university, profile.year, profile.faculty].filter(Boolean).join("・")||"所属を入力してください"}
                </div>
              )}
            </div>
          </div>

          {/* Email */}
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:5 }}>
              メールアドレス <span style={{ fontWeight:400 }}>（マッチ通知の送信先）</span>
            </div>
            {editing ? (
              <input type="email" value={profile.email} onChange={e=>setP("email",e.target.value)}
                placeholder="you@example.com"
                style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px",
                  border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13, outline:"none",
                  fontFamily:"inherit", color:T.text }}/>
            ) : (
              <div style={{ fontSize:13, color:profile.email?T.text:T.sub }}>
                {profile.email||"メールアドレスを追加しよう"}
              </div>
            )}
          </div>

          {/* Bio */}
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:5 }}>自己紹介</div>
            {editing ? (
              <div>
                <textarea value={profile.bio} onChange={e=>setP("bio",e.target.value.slice(0,150))}
                  placeholder="一橋大学3年です。接客が好きで、コミュニティの雰囲気を大切にしたいと思っています。"
                  rows={3}
                  style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px",
                    border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13, outline:"none",
                    resize:"vertical", fontFamily:"inherit", color:T.text }}/>
                <div style={{ fontSize:10, color:T.sub, textAlign:"right", marginTop:2 }}>{(profile.bio||"").length}/150</div>
              </div>
            ) : (
              <div style={{ fontSize:13, color:profile.bio?T.text:T.sub, lineHeight:1.6 }}>
                {profile.bio||"自己紹介を追加しよう"}
              </div>
            )}
          </div>
        </div>

        {/* ── Type result ── */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:12, fontWeight:600, color:T.sub, marginBottom:8 }}>バイト価値観タイプ</div>
          {profile.mbtiCode ? (
            <div>
              <TypeCard code={profile.mbtiCode} values={profile.mbtiValues} ac={T.primary} bg="#FFF0EE"/>
              {editing && (
                <button onClick={()=>nav("mypage")} style={{ marginTop:8, background:"none", border:"none",
                  cursor:"pointer", fontSize:12, color:T.primary, fontWeight:600, padding:0 }}>
                  → 再診断する（マイページから）
                </button>
              )}
            </div>
          ) : (
            <div style={{ background:"#fff", borderRadius:16, padding:"16px 20px",
              border:`1px solid ${T.border}`, textAlign:"center" }}>
              <div style={{ fontSize:13, fontWeight:600, color:T.text, marginBottom:4 }}>
                まだ診断が完了していません
              </div>
              <div style={{ fontSize:12, color:T.sub, marginBottom:12 }}>
                8問の診断で相性スコアが自動計算されます
              </div>
              <Btn label="マイページで診断する →" onClick={()=>nav("mypage")} size="sm"/>
            </div>
          )}
        </div>

        {/* ── MBTI (self-reported, optional) ── */}
        <div style={{ background:"#fff", borderRadius:16, padding:"18px 20px",
          border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
            <span style={{ fontSize:14, fontWeight:700, color:T.text }}>MBTI</span>
            <span style={{ fontSize:10, color:T.sub, background:"#F2F2F7",
              borderRadius:10, padding:"2px 8px" }}>任意</span>
          </div>
          <div style={{ fontSize:11, color:T.sub, lineHeight:1.6, marginBottom:12 }}>
            一般的なMBTIを知っていれば入力できます。相性スコアの計算には使いません。
            マッチした店長があなたを知る手がかりになります。
          </div>
          {editing ? (
            <select value={profile.realMbti||""} onChange={e=>setP("realMbti", e.target.value)}
              style={{ width:"100%", boxSizing:"border-box", padding:"10px 12px",
                border:`1.5px solid ${T.border}`, borderRadius:10, fontSize:13,
                outline:"none", fontFamily:"inherit", background:"#fff",
                color: profile.realMbti?T.text:T.sub }}>
              <option value="">未設定 / わからない</option>
              {MBTI_TYPES.map(t=>(
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          ) : (
            <div style={{ fontSize:13, color:profile.realMbti?T.text:T.sub, fontWeight:profile.realMbti?700:400,
              fontFamily:profile.realMbti?"monospace":"inherit" }}>
              {profile.realMbti || "未設定"}
            </div>
          )}
        </div>

        {/* ── Job-seeking status ── */}
        <div style={{ background:"#fff", borderRadius:16, padding:"18px 20px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text }}>バイト募集ステータス</div>
              <div style={{ fontSize:11, color:T.sub, marginTop:2 }}>
                {profile.seeking ? "現在、新しいバイトを探しています" : "現在は探していません"}
              </div>
            </div>
            {editing ? (
              <button onClick={()=>setP("seeking", !profile.seeking)} style={{
                width:52, height:30, borderRadius:15, border:"none", cursor:"pointer",
                background: profile.seeking?T.like:"#D0D0D0", position:"relative", flexShrink:0,
                transition:"background 0.2s" }}>
                <div style={{ width:24, height:24, borderRadius:"50%", background:"#fff",
                  position:"absolute", top:3, left:profile.seeking?25:3, transition:"left 0.2s",
                  boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
              </button>
            ) : (
              <span style={{ fontSize:12, fontWeight:700, flexShrink:0,
                color: profile.seeking?T.like:T.sub,
                background: profile.seeking?`${T.like}12`:"#F2F2F7",
                borderRadius:20, padding:"5px 12px" }}>
                {profile.seeking ? "🟢 募集中" : "⚪️ 停止中"}
              </span>
            )}
          </div>
        </div>

        {/* ── Desired conditions ── */}
        <div style={{ background:"#fff", borderRadius:16, padding:"20px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:16 }}>希望条件</div>

          {/* Genre */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:8 }}>希望業種（複数可）</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {GENRES.map(g=>{
                const on=(profile.desiredGenres||[]).includes(g);
                return (
                  <button key={g} onClick={()=>editing&&toggleArr("desiredGenres",g)} style={{
                    padding:"6px 12px", borderRadius:20, border:"none",
                    cursor:editing?"pointer":"default",
                    fontSize:11, fontWeight:600,
                    background:on?T.primary:"#F2F2F7", color:on?"#fff":T.sub,
                  }}>{g}</button>
                );
              })}
            </div>
          </div>

          {/* Area */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:8 }}>希望エリア（複数可）</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {AREAS.map(a=>{
                const on=(profile.desiredAreas||[]).includes(a);
                return (
                  <button key={a} onClick={()=>editing&&toggleArr("desiredAreas",a)} style={{
                    padding:"6px 12px", borderRadius:20, border:"none",
                    cursor:editing?"pointer":"default",
                    fontSize:11, fontWeight:600,
                    background:on?T.primary:"#F2F2F7", color:on?"#fff":T.sub,
                  }}>{a}</button>
                );
              })}
            </div>
          </div>

          {/* Days */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:8 }}>希望曜日</div>
            <div style={{ display:"flex", gap:5 }}>
              {DAYS.map(d=>{
                const on=(profile.desiredDays||[]).includes(d);
                return (
                  <button key={d} onClick={()=>editing&&toggleArr("desiredDays",d)} style={{
                    width:36, height:36, borderRadius:"50%", border:"none",
                    cursor:editing?"pointer":"default", fontSize:12, fontWeight:600,
                    background:on?T.primary:"#F2F2F7", color:on?"#fff":T.sub,
                  }}>{d}</button>
                );
              })}
            </div>
          </div>

          {/* Pay */}
          <div>
            <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginBottom:8 }}>希望時給（最低）</div>
            {editing ? (
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <input type="number" value={profile.desiredPayMin}
                  onChange={e=>setP("desiredPayMin",e.target.value)}
                  placeholder="1100"
                  style={{ width:100, padding:"9px 12px", border:`1.5px solid ${T.border}`,
                    borderRadius:10, fontSize:14, outline:"none", fontFamily:"inherit" }}/>
                <span style={{ fontSize:13, color:T.sub }}>円以上</span>
              </div>
            ) : (
              <span style={{ fontSize:14, fontWeight:700, color:profile.desiredPayMin?T.text:T.sub }}>
                {profile.desiredPayMin?`¥${profile.desiredPayMin}以上`:"未設定"}
              </span>
            )}
          </div>
        </div>

        {/* ── PR tags ── */}
        <div style={{ background:"#fff", borderRadius:16, padding:"20px", border:`1px solid ${T.border}`, marginBottom:20 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:4 }}>自己PRタグ</div>
          <div style={{ fontSize:11, color:T.sub, marginBottom:12 }}>
            {editing ? "あてはまるものをすべて選んでください" : ""}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {TAGS.map(tag=>{
              const on=(profile.prTags||[]).includes(tag);
              return (
                <button key={tag} onClick={()=>editing&&toggleArr("prTags",tag)} style={{
                  padding:"6px 12px", borderRadius:20,
                  border:`1.5px solid ${on?T.primary:T.border}`,
                  fontSize:11, fontWeight:600, cursor:editing?"pointer":"default",
                  background:on?`${T.primary}12`:"#fff", color:on?T.primary:T.sub,
                }}>{tag}</button>
              );
            })}
          </div>
        </div>

        {/* Manager page link */}
        <button onClick={()=>nav("manager")} style={{ width:"100%", padding:"14px", background:"#F2F2F7",
          border:"none", borderRadius:14, fontSize:13, fontWeight:600, cursor:"pointer",
          color:T.sub, display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
          <span>店長として登録する</span>
          <Building2 size={18}/>
        </button>

        {/* Settings / legal */}
        <div style={{ fontSize:12, fontWeight:700, color:T.sub, marginBottom:8, paddingLeft:2 }}>設定</div>
        <div style={{ background:"#fff", borderRadius:14, border:`1px solid ${T.border}`, overflow:"hidden", marginBottom:20 }}>
          {[
            ["使い方・このアプリについて","guide"],
            ["お知らせ","notifications"],
            ["お問い合わせ","contact"],
            ["利用規約","terms"],
            ["プライバシーポリシー","privacy"],
          ].map(([label,dest],i,arr)=>(
            <button key={dest} onClick={()=>nav(dest)} style={{ width:"100%", padding:"14px 16px",
              background:"none", border:"none", cursor:"pointer",
              borderBottom:i<arr.length-1?`1px solid ${T.border}`:"none",
              display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <span style={{ fontSize:13, color:T.text }}>{label}</span>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                {dest==="notifications" && unread>0 && (
                  <span style={{ minWidth:18, height:18, borderRadius:9, background:T.primary,
                    color:"#fff", fontSize:10, fontWeight:800, lineHeight:"18px",
                    textAlign:"center", padding:"0 5px", boxSizing:"border-box" }}>
                    {unread>9?"9+":unread}
                  </span>
                )}
                <ChevronRight size={18} color={T.sub}/>
              </div>
            </button>
          ))}
        </div>

        {/* Logout */}
        <button onClick={()=>nav("__logout")} style={{ width:"100%", padding:"14px",
          background:"none", border:`1px solid ${T.border}`, borderRadius:14,
          fontSize:13, fontWeight:600, cursor:"pointer", color:T.sub }}>
          ログアウト
        </button>
      </div>
    </div>
  );
}

// ══ MANAGER DASHBOARD ════════════════════════════════════════════════════════
// Demo pool of students who have "liked" a manager (incoming likes)
const INCOMING_SEEKERS = [
  { id:"seek1", name:"佐々木 蓮", faculty:"商学部3年", code:"DMCF", values:[62,72,80,64], compat:91, pr:["接客が好き","チームワーク重視"] },
  { id:"seek2", name:"井上 美优", faculty:"社会学部2年", code:"IMCR", values:[28,68,55,35], compat:84, pr:["まじめに取り組む","未経験スタート"] },
  { id:"seek3", name:"高橋 大和", faculty:"経済学部3年", code:"DSBF", values:[80,32,28,72], compat:67, pr:["自分のペースで","落ち着いて対応できる"] },
];

function ManagerDashboard({ nav }) {
  const [managers, setManagers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [matches, setMatches] = useState([]);
  const [outbox, setOutbox] = useState([]);
  const [incoming, setIncoming] = useState(INCOMING_SEEKERS);
  const [chatMatch, setChatMatch] = useState(null);
  const [matchCelebrate, setMatchCelebrate] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    // 今ログインしている店長自身の店をSupabaseから読む
    const me = await getCurrentUser();
    let myShop = null;
    if (me) {
      const m = await getManager(me.user.id);
      if (m) {
        myShop = {
          id: m.id, name: m.name, age: m.age||30, shop: m.shop, genre: m.genre, area: m.area,
          years: m.years||1, staffCount: m.staff_count||5, pay: m.pay||1000,
          retention: m.retention||70, rating: 0, reviews: 0,
          catchphrase: m.catchphrase, habit: m.habit, avoid: m.avoid,
          teamComments: m.team_comments||[],
          mbti: { code: m.mbti_code, values: m.mbti_values||[50,50,50,50],
                  coachType: (COACH[m.mbti_code]||{}).name, coachDesc: (COACH[m.mbti_code]||{}).desc },
          photoUrl: m.photo_url||"", storePhotoUrl: m.store_photo_url||"",
          recruiting: m.recruiting, recruitRoles: m.recruit_roles||[],
          bg: "#F2F2F7", ac: T.primary, initials: (m.name||"").slice(0,2),
        };
      }
    }
    const all = myShop ? [myShop] : [...SAMPLE];
    setManagers(all);
    const sel = selected || myShop || all[0];
    setSelected(prev => prev || sel);

    let mt = [];
    if (me && sel) {
      try {
        const { data: rows } = await supabase
          .from("matches").select("*, seekers(name, mbti_code, real_mbti)")
          .eq("manager_id", sel.id);
        mt = (rows||[]).map(r => ({
          id: r.id, managerId: r.manager_id, managerName: sel.name, shop: sel.shop,
          seekerEmail: r.seeker_id, seekerName: r.seekers?.name || "学生",
          code: r.seekers?.mbti_code || "", realMbti: r.seekers?.real_mbti || "",
          compat: r.compat || 75, matchedAt: r.created_at,
        }));
      } catch(e) { console.log("read manager matches:", e.message); }
    }
    setMatches(mt);
    const ob = (await stGet("mail_outbox")) || [];
    setOutbox(ob);

    // この店へのLIKEをSupabaseのlikesテーブルから読む
    let incomingFromDb = [];
    if (sel && me) {
      try {
        const { data: likeRows } = await supabase
          .from("likes").select("seeker_id, created_at, seekers(name, year, faculty, mbti_code, mbti_values, real_mbti, pr_tags)")
          .eq("manager_id", sel.id);
        incomingFromDb = (likeRows||[]).map(r => ({
          id: r.seeker_id, seekerEmail: r.seeker_id,
          name: r.seekers?.name || "学生",
          faculty: [r.seekers?.year, r.seekers?.faculty].filter(Boolean).join(" "),
          code: r.seekers?.mbti_code || "",
          values: r.seekers?.mbti_values || [50,50,50,50],
          realMbti: r.seekers?.real_mbti || "",
          compat: 75, pr: r.seekers?.pr_tags || [],
        }));
      } catch(e) { console.log("read likes:", e.message); }
    }

    const dismissed = (await stGet("mgr_dismissed_seekers")) || [];
    const matchedEmails = new Set(mt.filter(x=>sel && x.managerId===sel.id).map(x=>x.seekerEmail));
    const demo = INCOMING_SEEKERS.map(s=>({ ...s, seekerEmail:s.id }));
    const merged = [...incomingFromDb, ...demo]
      .filter(s=>!dismissed.includes(s.seekerEmail || s.id))
      .filter(s=>!matchedEmails.has(s.seekerEmail || s.id));
    const seen = new Set();
    setIncoming(merged.filter(s=>{ const k=s.seekerEmail||s.id; if(seen.has(k))return false; seen.add(k); return true; }));

    // Feedback summary: reviews + condition checks + the staff peer assessment.
    if (sel) {
      try {
        const [rvs, peers] = await Promise.all([getReviews(sel.id), getPeerTypes(sel.id)]);
        let conds = [];
        if (me && !String(sel.id).startsWith("s")) {
          const { data: cRows } = await supabase
            .from("conditions").select("scores, created_at").eq("manager_id", sel.id);
          conds = (cRows||[]).map(c=>({ scores: c.scores||[], at: c.created_at }));
        }
        setFeedback(buildFeedbackSummary({
          reviews: rvs, conditions: conds, peers,
          selfValues: sel.mbti?.values || [],
        }));
      } catch(e) { console.log("feedback summary:", e.message); }
    }
    setLoading(false);
  }
  useEffect(()=>{ refresh(); },[]);

 // Manager likes a student back → creates a match + chat thread
  async function likeBackSeeker(seeker) {
    if(!selected) return;
    const seekerEmail = seeker.seekerEmail || seeker.id;
    // Supabaseのmatchesテーブルに保存（seeker.id はUUID）
    const me = await getCurrentUser();
    if (me && seeker.id && !String(seeker.id).startsWith("s")) {
      try {
        await supabase.from("matches").insert({
          seeker_id: seeker.id, manager_id: selected.id, compat: seeker.compat || 75,
        });
      } catch(e) { console.log("insert match:", e.message); }
    }
    // ローカルにもマッチを記録（既存のチャット等が動くように）
    const match = await recordMatch({ manager: selected, seeker: { ...seeker, seekerEmail }, compat: seeker.compat });
    await removeIncomingLike(selected.id, seekerEmail);
    const dismissed = (await stGet("mgr_dismissed_seekers")) || [];
    await stSet("mgr_dismissed_seekers", [...dismissed, seekerEmail]);
    await refresh();
    if(match) setMatchCelebrate({ manager: selected, seeker, compat: seeker.compat, email: match.email });
  }
  if (loading || !selected) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", color:T.sub }}>
      読み込み中…
    </div>
  );

  const myMatches = matches.filter(mt=>mt.managerId===selected.id);
  const ct = COACH[selected.mbti.code] || {};
  // Demo seeker-condition data for the dashboard's retention view
  const condSeed = [
    { name:"応募者A", score:5, weeks:8 },
    { name:"応募者B", score:4, weeks:6 },
    { name:"応募者C", score:2, weeks:3, alert:true },
  ];

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      <TopBar title="店長ダッシュボード" onBack={()=>nav("__logout")}/>

      {/* Manager switcher (if multiple) */}
      {managers.length>1 && (
        <div style={{ background:"#fff", padding:"10px 14px", borderBottom:`1px solid ${T.border}`,
          display:"flex", gap:8, overflowX:"auto" }}>
          {managers.map(m=>(
            <button key={m.id} onClick={()=>setSelected(m)} style={{ flexShrink:0,
              padding:"6px 12px", borderRadius:20, border:"none", cursor:"pointer",
              fontSize:12, fontWeight:600,
              background:selected.id===m.id?T.primary:"#F2F2F7",
              color:selected.id===m.id?"#fff":T.sub }}>{m.shop}</button>
          ))}
        </div>
      )}

      <div style={{ padding:"16px" }}>
        {/* Profile summary */}
        <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", gap:14, alignItems:"center", marginBottom:14 }}>
            <div style={{ width:56, height:56, borderRadius:"50%", overflow:"hidden", background:selected.bg, flexShrink:0 }}>
              <Avatar m={selected} size={56} round={true}/>
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:16, fontWeight:700, color:T.text }}>{selected.name}</div>
              <div style={{ fontSize:12, color:T.sub }}>{selected.shop}</div>
            </div>
            <div style={{ background:selected.bg, borderRadius:20, padding:"5px 12px" }}>
              <span style={{ fontFamily:"monospace", fontSize:12, fontWeight:800, color:selected.ac }}>{selected.mbti.code}</span>
            </div>
          </div>
          <div style={{ fontSize:11, color:T.sub }}>🏆 {ct.name}</div>
        </div>

        {/* KPI row */}
        <div style={{ display:"flex", gap:10, marginBottom:14 }}>
          {[
            [myMatches.length, "マッチ", T.primary],
            [`${selected.retention||"-"}%`, "3ヶ月継続", T.like],
            [selected.staffCount||"-", "在籍人数", T.text],
          ].map(([v,l,c],i)=>(
            <div key={i} style={{ flex:1, background:"#fff", borderRadius:14, padding:"16px 8px",
              border:`1px solid ${T.border}`, textAlign:"center" }}>
              <div style={{ fontSize:22, fontWeight:800, color:c }}>{v}</div>
              <div style={{ fontSize:10, color:T.sub, marginTop:2 }}>{l}</div>
            </div>
          ))}
        </div>

        {/* Incoming likes (bidirectional) */}
        {incoming.length>0 && (
          <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
              <span style={{ fontSize:14, fontWeight:700, color:T.text }}>あなたにLIKEした学生</span>
              <span style={{ fontSize:11, fontWeight:700, color:"#fff", background:T.primary,
                borderRadius:20, padding:"1px 8px" }}>{incoming.length}</span>
            </div>
            <div style={{ fontSize:11, color:T.sub, marginBottom:14 }}>
              LIKEを返すとマッチが成立し、メッセージができるようになります
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {incoming.map(s=>{
                const cc = s.compat>=80?T.like:s.compat>=60?"#FF9F0A":T.pass;
                return (
                  <div key={s.id} style={{ border:`1px solid ${T.border}`, borderRadius:14, overflow:"hidden" }}>
                    <div style={{ display:"flex", gap:12, padding:"12px", alignItems:"center" }}>
                      <div style={{ width:48, height:48, borderRadius:"50%", background:"#F2F2F7",
                        display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>🙋</div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:14, fontWeight:700, color:T.text }}>{s.name}</div>
                        <div style={{ fontSize:11, color:T.sub }}>{s.faculty}</div>
                        <div style={{ display:"flex", gap:5, marginTop:4, flexWrap:"wrap" }}>
                          <span style={{ fontFamily:"monospace", fontSize:10, fontWeight:700, color:T.primary }}>{s.code}</span>
                          {s.realMbti && (
                            <span style={{ fontFamily:"monospace", fontSize:9, fontWeight:700, color:T.sub,
                              background:"#F2F2F7", padding:"1px 7px", borderRadius:10 }}>
                              MBTI {s.realMbti}
                            </span>
                          )}
                          {s.pr.map(p=>(
                            <span key={p} style={{ fontSize:9, background:"#F2F2F7", color:T.sub, padding:"1px 7px", borderRadius:10 }}>{p}</span>
                          ))}
                        </div>
                      </div>
                      <div style={{ textAlign:"center", flexShrink:0 }}>
                        <div style={{ fontSize:15, fontWeight:800, color:cc }}>{s.compat}%</div>
                        <div style={{ fontSize:9, color:T.sub }}>相性</div>
                      </div>
                    </div>
                    <div style={{ display:"flex", borderTop:`1px solid ${T.border}` }}>
                      <button onClick={()=>passSeeker(s)} style={{ flex:1, padding:"11px", border:"none",
                        borderRight:`1px solid ${T.border}`, background:"none", cursor:"pointer",
                        fontSize:12, fontWeight:700, color:T.sub }}>スキップ</button>
                      <button onClick={()=>likeBackSeeker(s)} style={{ flex:2, padding:"11px", border:"none",
                        background:"none", cursor:"pointer", fontSize:12, fontWeight:700, color:T.like,
                        display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                        <Heart size={15} color={T.like} fill={T.like}/> LIKEを返す
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Matches list */}
        <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>
            マッチした学生
          </div>
          {myMatches.length===0 ? (
            <div style={{ textAlign:"center", padding:"20px 0", color:T.sub }}>
              <div style={{ fontSize:28, marginBottom:8 }}>📭</div>
              <div style={{ fontSize:12 }}>まだマッチした学生はいません。<br/>「探す」から学生がLIKEするとここに表示されます。</div>
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {myMatches.map(mt=>{
                const seekerLabel = mt.seekerName || mt.email?.body?.split("\n")[0]?.replace(" さん","") || "学生";
                return (
                <div key={mt.id} style={{ display:"flex", alignItems:"center", gap:12,
                  padding:"10px 0", borderBottom:`1px solid ${T.border}` }}>
                  <div style={{ width:44, height:44, borderRadius:"50%", background:"#F2F2F7",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>🙋</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:T.text }}>{seekerLabel}</span>
                      {mt.realMbti && (
                        <span style={{ fontFamily:"monospace", fontSize:9, fontWeight:700, color:T.sub,
                          background:"#F2F2F7", padding:"1px 7px", borderRadius:10 }}>{mt.realMbti}</span>
                      )}
                    </div>
                    <div style={{ fontSize:11, color:T.sub }}>
                      {new Date(mt.matchedAt).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})} にマッチ
                    </div>
                  </div>
                  <button onClick={()=>setChatMatch(mt)} style={{ background:`${T.primary}12`,
                    border:"none", borderRadius:20, padding:"7px 14px", cursor:"pointer",
                    fontSize:11, fontWeight:700, color:T.primary, flexShrink:0 }}>
                    メッセージ
                  </button>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Feedback summary (aggregated — no individual comments) */}
        {feedback && (
          <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
              <span style={{ fontSize:14, fontWeight:700, color:T.text }}>学生からのフィードバック要約</span>
              <span style={{ fontSize:10, color:T.sub }}>自動集計</span>
            </div>
            <div style={{ fontSize:11, color:T.sub, marginBottom:14, lineHeight:1.6 }}>
              誰が何を書いたかは表示されません。集まった回答の傾向だけをまとめています。
            </div>

            {/* Numbers */}
            <div style={{ display:"flex", gap:8, marginBottom:14 }}>
              {[
                [feedback.rv.count>0 ? feedback.rv.avg : "-", `クチコミ${feedback.rv.count}件`, "#FF9F0A"],
                [feedback.condOverall ?? "-", `職場環境(${feedback.conditionCount})`, T.like],
                [feedback.peer.count>0 ? feedback.peer.count : "-", "タイプ評価", T.primary],
              ].map(([v,l,c],i)=>(
                <div key={i} style={{ flex:1, background:"#FAFAFA", borderRadius:12, padding:"12px 6px",
                  textAlign:"center" }}>
                  <div style={{ fontSize:19, fontWeight:800, color:c }}>{v}</div>
                  <div style={{ fontSize:9, color:T.sub, marginTop:2 }}>{l}</div>
                </div>
              ))}
            </div>

            {/* The same 3-axis view students see on the swipe card */}
            {feedback.condOverall !== null && (
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:700, color:T.sub, marginBottom:8 }}>
                  学生に表示されている職場環境
                </div>
                <div style={{ display:"flex", gap:14, alignItems:"center",
                  background:"#FAFAFA", borderRadius:12, padding:"12px 14px" }}>
                  <EnvRadar values={feedback.condAvg} size={104}/>
                  <div style={{ flex:1, minWidth:0, display:"flex", flexDirection:"column", gap:9 }}>
                    {CONDITION_QUESTIONS.map((q,i)=>(
                      <div key={q.key}>
                        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                          <span style={{ fontSize:10, color:T.sub }}>{q.short}</span>
                          <span style={{ fontSize:11, fontWeight:800, color:T.text }}>{feedback.condAvg[i]}</span>
                        </div>
                        <div style={{ height:6, background:"#EFEFF4", borderRadius:3, overflow:"hidden" }}>
                          <div style={{ height:"100%", borderRadius:3, background:T.primary,
                            width:`${Math.max(0,Math.min(100,(feedback.condAvg[i]/5)*100))}%` }}/>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Self-evaluation vs staff evaluation */}
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:11, fontWeight:700, color:T.sub, marginBottom:8 }}>
                自己評価と他者評価
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <div style={{ flex:1, minWidth:0, background:"#FFF0EE", borderRadius:10, padding:"9px 11px" }}>
                  <div style={{ fontSize:9, color:T.primary, fontWeight:600, marginBottom:2 }}>自己評価（あなたの回答）</div>
                  <div style={{ fontFamily:"monospace", fontSize:13, fontWeight:800, color:T.primary }}>{selected.mbti.code}</div>
                  <div style={{ fontSize:10, color:T.sub, marginTop:2, overflow:"hidden",
                    textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{COACH[selected.mbti.code]?.name||""}</div>
                </div>
                <div style={{ flex:1, minWidth:0, background:"#F2F2F7", borderRadius:10, padding:"9px 11px" }}>
                  <div style={{ fontSize:9, color:T.sub, fontWeight:600, marginBottom:2 }}>
                    他者評価{feedback.peer.count>0 ? `（スタッフ${feedback.peer.count}人の平均）` : ""}
                  </div>
                  {feedback.peer.count>0 ? (
                    <>
                      <div style={{ fontFamily:"monospace", fontSize:13, fontWeight:800, color:T.text }}>{feedback.peer.code}</div>
                      <div style={{ fontSize:10, color:T.sub, marginTop:2, overflow:"hidden",
                        textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{COACH[feedback.peer.code]?.name||""}</div>
                    </>
                  ) : (
                    <div style={{ fontSize:11, fontWeight:600, color:T.sub, marginTop:4 }}>まだありません</div>
                  )}
                </div>
              </div>
              <div style={{ background:"#FAFAFA", borderRadius:12, padding:"12px 14px", marginTop:8 }}>
                <TypeCompare selfValues={selected.mbti.values} peer={feedback.peer} ac={T.primary}/>
              </div>
              <div style={{ fontSize:10, color:T.sub, marginTop:6, lineHeight:1.5 }}>
                {feedback.gap !== null
                  ? `4軸の平均差 ${feedback.gap} ポイント（${gapLabel(feedback.gap)}）`
                  : "マッチした学生が働き始めると、マイページから店長タイプを答えられます。答えが集まるとここに他者評価が並びます。"}
              </div>
            </div>

            {/* Tags */}
            {feedback.topTags.length>0 && (
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:700, color:T.sub, marginBottom:8 }}>よく選ばれた項目</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                  {feedback.topTags.map(([t,c])=>(
                    <span key={t} style={{ fontSize:11, fontWeight:600, color:"#B45309",
                      background:"#FFFBF0", border:"1px solid #FFE3A3",
                      borderRadius:20, padding:"4px 11px" }}>{t} ×{c}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Generated summary */}
            <div style={{ background:"#FAFAFA", borderRadius:12, padding:"13px 15px" }}>
              <div style={{ fontSize:11, fontWeight:700, color:T.sub, marginBottom:7 }}>まとめ</div>
              {feedback.lines.map((l,i)=>(
                <div key={i} style={{ fontSize:12, color:T.text, lineHeight:1.7,
                  marginBottom:i<feedback.lines.length-1?5:0 }}>・{l}</div>
              ))}
            </div>
          </div>
        )}

        {/* Staff condition monitor */}
        <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
            <span style={{ fontSize:14, fontWeight:700, color:T.text }}>スタッフの定着モニター</span>
            <span style={{ fontSize:10, color:T.sub }}>隔週チェック</span>
          </div>
          <div style={{ fontSize:11, color:T.sub, marginBottom:14 }}>
            スコアが下がった学生には早めの1on1を提案します
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {condSeed.map((s,i)=>(
              <div key={i} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:22 }}>{EMOJIS[s.score-1]}</span>
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                    <span style={{ fontSize:12, fontWeight:600, color:T.text }}>{s.name}</span>
                    <span style={{ fontSize:10, color:T.sub }}>勤務{s.weeks}週目</span>
                  </div>
                  <div style={{ height:4, background:"#F2F2F7", borderRadius:2, overflow:"hidden" }}>
                    <div style={{ height:"100%", borderRadius:2, width:`${s.score*20}%`,
                      background:s.score>=4?T.like:s.score>=3?"#FF9F0A":T.pass }}/>
                  </div>
                </div>
                {s.alert && (
                  <span style={{ fontSize:9, fontWeight:700, color:T.pass, background:`${T.pass}12`,
                    borderRadius:10, padding:"3px 8px", flexShrink:0 }}>要フォロー</span>
                )}
              </div>
            ))}
          </div>
          {condSeed.some(s=>s.alert) && (
            <div style={{ marginTop:14, background:`${T.pass}0A`, border:`1px solid ${T.pass}22`,
              borderRadius:10, padding:"11px 13px" }}>
              <div style={{ fontSize:12, fontWeight:700, color:T.pass, marginBottom:3 }}>⚠️ 応募者Cのスコアが低下しています</div>
              <div style={{ fontSize:11, color:T.sub, lineHeight:1.5 }}>
                「最近どう？」と声をかけてみましょう。改善しない場合、Tenchoが他店舗への異動を提案します。
              </div>
            </div>
          )}
        </div>

        {/* Sent mail log */}
        {outbox.length>0 && (
          <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>送信済み通知メール</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {outbox.slice(0,5).map((mail,i)=>(
                <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start",
                  paddingBottom:8, borderBottom:i<Math.min(outbox.length,5)-1?`1px solid ${T.border}`:"none" }}>
                  <Check size={16} color={T.like} style={{ flexShrink:0, marginTop:2 }}/>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:600, color:T.text, overflow:"hidden",
                      textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{mail.subject}</div>
                    <div style={{ fontSize:10, color:T.sub, wordBreak:"break-all" }}>宛先: {mail.to}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ fontSize:10, color:T.sub, marginTop:10 }}>
              ※ デモ版のため実送信は行われません
            </div>
          </div>
        )}

        {/* Footer: legal & support links */}
        <div style={{ display:"flex", justifyContent:"center", flexWrap:"wrap", gap:16, marginTop:20 }}>
          {[["使い方","guide"],["お知らせ","notifications"],["お問い合わせ","contact"],["利用規約","terms"],["プライバシーポリシー","privacy"]].map(([l,d])=>(
            <button key={d} onClick={()=>nav(d)} style={{ background:"none", border:"none",
              cursor:"pointer", fontSize:12, color:T.sub, textDecoration:"underline" }}>{l}</button>
          ))}
        </div>
      </div>

      {chatMatch && (
        <ChatModal match={chatMatch} viewerRole="manager" onClose={()=>setChatMatch(null)}/>
      )}

      {matchCelebrate && (
        <MatchModal
          manager={matchCelebrate.manager}
          seekerName={matchCelebrate.seeker.name}
          compat={matchCelebrate.compat}
          email={matchCelebrate.email}
          onClose={()=>setMatchCelebrate(null)}
          onGoMatches={()=>{
            const m = matchCelebrate;
            setMatchCelebrate(null);
            setChatMatch({ id:`match_${m.manager.id}__${m.seeker.seekerEmail||m.seeker.id}`,
              managerId:m.manager.id, managerName:m.manager.name, shop:m.manager.shop,
              seekerEmail:m.seeker.seekerEmail||m.seeker.id, seekerName:m.seeker.name });
          }}
        />
      )}
    </div>
  );
}

// ══ ADMIN DASHBOARD ══════════════════════════════════════════════════════════
function AdminDashboard({ nav }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("overview");

  useEffect(()=>{
    (async()=>{
      let submitted = [];
      try {
        const rawM = await getAllManagers();
        submitted = rawM.map(m=>({
          id: m.id, name: m.name, shop: m.shop, genre: m.genre, area: m.area,
          mbti: { code: m.mbti_code, values: m.mbti_values||[] },
          recruiting: m.recruiting,
        }));
      } catch(e) { console.log("admin read managers:", e.message); }
      let matches = [];
      try {
        const { data: matchRows } = await supabase
          .from("matches").select("*, seekers(name), managers(name, shop)")
          .order("created_at", { ascending: false });
        matches = (matchRows||[]).map(r=>({
          id: r.id, managerId: r.manager_id, seekerEmail: r.seeker_id,
          managerName: r.managers?.name || "店長",
          shop: r.managers?.shop || "店舗",
          seekerName: r.seekers?.name || "学生",
          compat: r.compat || 75, matchedAt: r.created_at,
        }));
      } catch(e) { console.log("admin read matches:", e.message); }
      const likes     = (await stGet("likes")) || [];
      let condition = [];
      try {
        const { data: condRows } = await supabase
          .from("conditions").select("*").order("created_at", { ascending: false });
        condition = (condRows||[]).map(r=>({
          date: r.created_at, shopId: r.manager_id, shopName: "",
          scores: r.scores||[], note: r.note||"",
        }));
      } catch(e) { console.log("admin read conditions:", e.message); }
      const outbox    = (await stGet("mail_outbox")) || [];
      const seekerProfile = await stGet("seeker_full_profile");
      const seekerType    = await stGet("seeker_type");
      const seekerName    = await stGet("seeker_name");
      // Supabaseから実際の学生を読む
      let realSeekers = [];
      let inquiries = [];
      try {
        const { data: seekerRows } = await supabase
          .from("seekers").select("id, name, faculty, mbti_code, profiles(email, banned)");
        realSeekers = (seekerRows||[]).map(s=>({
          key: s.id,
          name: s.name || "学生",
          code: s.mbti_code || "-",
          faculty: s.faculty || "",
          email: s.profiles?.email || "",
          likes: 0,
          real: true,
          banned: s.profiles?.banned || false,
        }));
      } catch(e) { console.log("admin read seekers:", e.message); }
      try {
        const { data: inqRows } = await supabase
          .from("inquiries").select("*").order("created_at", { ascending: false });
        inquiries = inqRows || [];
      } catch(e) { console.log("admin read inquiries:", e.message); }
      const banned = realSeekers.filter(s=>s.banned).map(s=>s.key);
      const realSeeker = realSeekers;
      const synthSeekers = [
        { key:"sasaki@example.com", name:"佐々木 蓮", code:"DMCF", faculty:"商学部2年", likes:4 },
        { key:"inoue@example.com", name:"井上 美咲", code:"IMCF", faculty:"社会学部3年", likes:6 },
        { key:"takahashi@example.com", name:"高橋 大和", code:"ISCR", faculty:"経済学部1年", likes:2 },
        { key:"watanabe@example.com", name:"渡辺 さくら", code:"DSCF", faculty:"法学部2年", likes:5 },
      ];
      const seekers = [...realSeeker, ...synthSeekers.map(s=>({ ...s, banned: banned.includes(s.key) }))];

      const allManagers = [...SAMPLE, ...submitted];

      setData({
        managers: allManagers,
        submittedCount: submitted.length,
        seekers,
        matches,
        condition,
        outbox,
        banned,
        inquiries,
      });
    })();
  },[]);

  if (!data) return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", color:T.sub }}>
      読み込み中…
    </div>
  );

  async function toggleBan(seekerKey, currentlyBanned, name) {
    if (!currentlyBanned) {
      if (!window.confirm(`${name} をBANしますか？\nBANすると、この学生は店長探し・マッチができなくなります。`)) return;
    }
    // Supabaseで実際の学生をBAN/解除（keyがUUIDのとき）
    if (String(seekerKey).length > 20) {
      try { await setBanned(seekerKey, !currentlyBanned); } catch(e) { console.log("setBanned:", e.message); }
    }
    setData(d=>({
      ...d,
      seekers: d.seekers.map(s=> s.key===seekerKey ? {...s, banned:!currentlyBanned} : s),
    }));
  }

  // Aggregate KPIs
  const totalManagers = data.managers.length;
  const totalSeekers  = data.seekers.length;
  const totalMatches  = data.matches.length;
  const totalLikes    = data.seekers.reduce((a,s)=>a+(s.likes||0),0);
  const matchRate = totalLikes>0 ? Math.round((totalMatches/totalLikes)*100) : 0;
  const avgRetention = Math.round(
    data.managers.reduce((a,m)=>a+(m.retention||0),0) / (data.managers.length||1)
  );
  // Condition avg (real seeker) as a proxy for satisfaction — average across both questions
  const condVals = data.condition.flatMap(c => c.scores || (c.score!==undefined?[c.score]:[]));
  const avgCondition = condVals.length>0
    ? (condVals.reduce((a,v)=>a+v,0)/condVals.length).toFixed(1)
    : "-";

  // Type distribution across managers
  const typeDist = {};
  data.managers.forEach(m=>{ typeDist[m.mbti.code]=(typeDist[m.mbti.code]||0)+1; });
  const topTypes = Object.entries(typeDist).sort((a,b)=>b[1]-a[1]).slice(0,5);

  // Area distribution
  const areaDist = {};
  data.managers.forEach(m=>{ areaDist[m.area]=(areaDist[m.area]||0)+1; });

  const KPI = ({ value, label, sub, color }) => (
    <div style={{ background:"#fff", borderRadius:14, padding:"16px 14px",
      border:`1px solid ${T.border}` }}>
      <div style={{ fontSize:26, fontWeight:800, color:color||T.text, lineHeight:1 }}>{value}</div>
      <div style={{ fontSize:11, color:T.text, fontWeight:600, marginTop:6 }}>{label}</div>
      {sub && <div style={{ fontSize:10, color:T.sub, marginTop:2 }}>{sub}</div>}
    </div>
  );

  return (
    <div style={{ background:T.bg, minHeight:"100vh", paddingBottom:40 }}>
      {/* Admin top bar (distinct dark style) */}
      <div style={{ background:"#1C1C1E", padding:"14px 20px",
        display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, zIndex:100 }}>
        <button onClick={()=>nav("__logout")} style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex" }}>
          <ChevronLeft size={22} color="#fff"/>
        </button>
        <span style={{ fontSize:16, fontWeight:700, color:"#fff" }}>運営ダッシュボード</span>
        <span style={{ marginLeft:"auto", fontSize:10, fontWeight:600, color:"#fff",
          background:"rgba(255,255,255,0.15)", borderRadius:20, padding:"3px 10px" }}>ADMIN</span>
      </div>

      {/* Tabs */}
      <div style={{ background:"#fff", display:"flex", borderBottom:`1px solid ${T.border}`,
        position:"sticky", top:50, zIndex:99, overflowX:"auto" }}>
        {[["overview","概要"],["managers","店舗"],["seekers","学生"],["matches","マッチ"],["retention","定着"],["inquiries","問い合わせ"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ flex:"1 0 auto", minWidth:64, padding:"12px 8px",
            border:"none", background:"none", cursor:"pointer", fontSize:12, fontWeight:700, whiteSpace:"nowrap",
            color:tab===k?T.primary:T.sub, borderBottom:`2px solid ${tab===k?T.primary:"transparent"}` }}>{l}</button>
        ))}
      </div>

      <div style={{ padding:"16px" }}>
        {/* ── OVERVIEW ── */}
        {tab==="overview" && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
              <KPI value={totalManagers} label="登録店舗数" sub={`うち新規${data.submittedCount}件`} color={T.primary}/>
              <KPI value={totalSeekers} label="登録学生数" color="#1D4ED8"/>
              <KPI value={totalMatches} label="マッチ成立数" color={T.like}/>
              <KPI value={`${matchRate}%`} label="マッチ率" sub={`LIKE ${totalLikes}件中`} color="#FF9F0A"/>
            </div>

            {/* Funnel */}
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>PoCファネル</div>
              {[
                ["登録学生", totalSeekers, "#1D4ED8"],
                ["LIKE送信", totalLikes, T.primary],
                ["マッチ成立", totalMatches, T.like],
                ["継続中（3ヶ月）", Math.max(0,Math.round(totalMatches*(avgRetention/100))), "#FF9F0A"],
              ].map(([label,val,color],i,arr)=>{
                const max = arr[0][1]||1;
                const pct = Math.round((val/max)*100);
                return (
                  <div key={label} style={{ marginBottom:12 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                      <span style={{ fontSize:12, color:T.text }}>{label}</span>
                      <span style={{ fontSize:12, fontWeight:700, color }}>{val}</span>
                    </div>
                    <div style={{ height:8, background:"#F2F2F7", borderRadius:4, overflow:"hidden" }}>
                      <div style={{ height:"100%", borderRadius:4, width:`${Math.max(pct,4)}%`, background:color }}/>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Health indicators */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              <KPI value={`${avgRetention}%`} label="平均3ヶ月継続率" sub="業界平均40-50%" color={T.like}/>
              <KPI value={avgCondition} label="平均満足度スコア" sub="5点満点" color={T.primary}/>
            </div>
          </div>
        )}

        {/* ── MANAGERS ── */}
        {tab==="managers" && (
          <div>
            {/* Type distribution */}
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>監督タイプ分布</div>
              {topTypes.map(([code,count])=>{
                const max = topTypes[0][1]||1;
                return (
                  <div key={code} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:9 }}>
                    <span style={{ fontFamily:"monospace", fontSize:11, fontWeight:700, color:T.primary, width:44, flexShrink:0 }}>{code}</span>
                    <div style={{ flex:1, height:6, background:"#F2F2F7", borderRadius:3, overflow:"hidden" }}>
                      <div style={{ height:"100%", borderRadius:3, width:`${(count/max)*100}%`, background:T.primary }}/>
                    </div>
                    <span style={{ fontSize:11, color:T.sub, width:44, flexShrink:0 }}>{COACH[code]?.name?.slice(0,4)||""}</span>
                    <span style={{ fontSize:12, fontWeight:700, color:T.text, width:20, textAlign:"right" }}>{count}</span>
                  </div>
                );
              })}
            </div>

            {/* Manager list */}
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>登録店舗一覧</div>
              <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
                {data.managers.map((m,i)=>{
                  const mMatches = data.matches.filter(mt=>mt.managerId===m.id).length;
                  return (
                    <div key={m.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 0",
                      borderBottom:i<data.managers.length-1?`1px solid ${T.border}`:"none" }}>
                      <div style={{ width:36, height:36, borderRadius:"50%", overflow:"hidden", background:m.bg||"#F2F2F7", flexShrink:0 }}>
                        <Avatar m={m} size={36} round={true}/>
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:13, fontWeight:600, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{m.shop}</div>
                        <div style={{ fontSize:10, color:T.sub }}>{m.name}・{m.area}</div>
                      </div>
                      <span style={{ fontFamily:"monospace", fontSize:10, fontWeight:700, color:m.ac||T.primary, flexShrink:0 }}>{m.mbti.code}</span>
                      <div style={{ textAlign:"center", width:40, flexShrink:0 }}>
                        <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{mMatches}</div>
                        <div style={{ fontSize:8, color:T.sub }}>マッチ</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── SEEKERS ── */}
        {tab==="seekers" && (
          <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
              <span style={{ fontSize:14, fontWeight:700, color:T.text }}>登録学生一覧</span>
              {data.banned.length>0 && (
                <span style={{ fontSize:10, fontWeight:700, color:T.pass, background:`${T.pass}12`,
                  borderRadius:20, padding:"3px 10px" }}>BAN中 {data.banned.length}名</span>
              )}
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
              {data.seekers.map((s,i)=>(
                <div key={s.key||i} style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 0",
                  borderBottom:i<data.seekers.length-1?`1px solid ${T.border}`:"none",
                  opacity:s.banned?0.55:1 }}>
                  <div style={{ width:38, height:38, borderRadius:"50%",
                    background:s.banned?"#F2F2F2":"#F2F2F7",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0,
                    filter:s.banned?"grayscale(1)":"none" }}>🙋</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:T.text,
                      textDecoration:s.banned?"line-through":"none" }}>
                      {s.name}
                      {s.real && <span style={{ fontSize:9, fontWeight:700, color:T.like, background:`${T.like}12`, borderRadius:8, padding:"1px 6px", marginLeft:6 }}>実データ</span>}
                      {s.banned && <span style={{ fontSize:9, fontWeight:700, color:T.pass, background:`${T.pass}12`, borderRadius:8, padding:"1px 6px", marginLeft:6 }}>BAN中</span>}
                    </div>
                    <div style={{ fontSize:10, color:T.sub }}>{s.faculty}</div>
                  </div>
                  <span style={{ fontFamily:"monospace", fontSize:10, fontWeight:700, color:T.primary, flexShrink:0 }}>{s.code}</span>
                  <button onClick={()=>toggleBan(s.key, s.banned, s.name)} style={{
                    flexShrink:0, border:`1px solid ${s.banned?T.border:T.pass}`, borderRadius:20,
                    padding:"5px 12px", fontSize:11, fontWeight:700, cursor:"pointer",
                    background: s.banned?"#F2F2F7":"#fff", color: s.banned?T.sub:T.pass }}>
                    {s.banned ? "解除" : "BAN"}
                  </button>
                </div>
              ))}
            </div>
            <div style={{ fontSize:10, color:T.sub, marginTop:12, lineHeight:1.5 }}>
              ※ BANした学生は店長探し・マッチができなくなります。デモのため一部は擬似データです。
            </div>
          </div>
        )}

        {/* ── MATCHES ── */}
        {tab==="matches" && (
          <div>
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:4 }}>マッチ履歴</div>
              <div style={{ fontSize:11, color:T.sub, marginBottom:14 }}>成立したマッチと送信された通知メール</div>
              {data.matches.length===0 ? (
                <div style={{ textAlign:"center", padding:"24px 0", color:T.sub, fontSize:12 }}>
                  まだマッチはありません
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
                  {data.matches.map((mt,i)=>(
                    <div key={mt.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 0",
                      borderBottom:i<data.matches.length-1?`1px solid ${T.border}`:"none" }}>
                      <div style={{ width:34, height:34, borderRadius:"50%", background:"#F2F2F7",
                        display:"flex", alignItems:"center", justifyContent:"center", fontSize:15, flexShrink:0 }}>🤝</div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:12, fontWeight:600, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{mt.shop}</div>
                        <div style={{ fontSize:10, color:T.sub }}>
                          {new Date(mt.matchedAt).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})}・相性{mt.compat}%
                        </div>
                      </div>
                      <span style={{ fontSize:9, fontWeight:600, color:T.like, background:`${T.like}12`,
                        borderRadius:8, padding:"2px 8px", flexShrink:0 }}>通知済</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Mail outbox */}
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>
                送信メールログ（{data.outbox.length}）
              </div>
              {data.outbox.length===0 ? (
                <div style={{ textAlign:"center", padding:"20px 0", color:T.sub, fontSize:12 }}>
                  送信されたメールはまだありません
                </div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  {data.outbox.slice(0,8).map((mail,i)=>(
                    <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                      <Check size={15} color={T.like} style={{ flexShrink:0, marginTop:2 }}/>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:11, fontWeight:600, color:T.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{mail.subject}</div>
                        <div style={{ fontSize:10, color:T.sub, wordBreak:"break-all" }}>{mail.to}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── RETENTION ── */}
        {tab==="retention" && (
          <div>
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}`, marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:4 }}>定着モニタリング</div>
              <div style={{ fontSize:11, color:T.sub, marginBottom:16 }}>
                コンディションチェックのスコア推移（実データ + デモ）
              </div>
              {/* Real seeker condition chart */}
              {data.condition.length>0 ? (
                <div style={{ position:"relative", height:70, marginBottom:8 }}>
                  <svg width="100%" height="70" style={{ overflow:"visible" }}>
                    {data.condition.slice(0,8).reverse().map((c,i,arr)=>{
                      const sc = a => (a.scores ? (a.scores.reduce((x,y)=>x+y,0)/a.scores.length) : a.score);
                      const x=(i/Math.max(arr.length-1,1))*100;
                      const y=58-(sc(c)/5)*46;
                      const nx=i+1<arr.length?((i+1)/Math.max(arr.length-1,1))*100:null;
                      const ny=nx!==null?58-(sc(arr[i+1])/5)*46:null;
                      return (
                        <g key={i}>
                          {nx!==null && <line x1={`${x}%`} y1={y} x2={`${nx}%`} y2={ny} stroke={T.primary} strokeWidth="2"/>}
                          <circle cx={`${x}%`} cy={y} r="4" fill={T.primary}/>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              ) : (
                <div style={{ fontSize:12, color:T.sub, textAlign:"center", padding:"12px 0" }}>
                  まだコンディションデータがありません
                </div>
              )}

              {/* Recent free-text notes from checks */}
              {data.condition.some(c=>c.note) && (
                <div style={{ marginTop:14, borderTop:`1px solid ${T.border}`, paddingTop:14 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:T.text, marginBottom:10 }}>スタッフのひとこと</div>
                  <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                    {data.condition.filter(c=>c.note).slice(0,5).map((c,i)=>{
                      const avg = c.scores ? (c.scores.reduce((x,y)=>x+y,0)/c.scores.length) : (c.score||3);
                      return (
                        <div key={i} style={{ background:"#F7F7F7", borderRadius:10, padding:"9px 11px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                            <span style={{ fontSize:14 }}>{EMOJIS[Math.round(avg)-1]}</span>
                            <span style={{ fontSize:10, fontWeight:600, color:T.text }}>{c.shopName}</span>
                            <span style={{ fontSize:9, color:T.sub, marginLeft:"auto" }}>
                              {new Date(c.date).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})}
                            </span>
                          </div>
                          <div style={{ fontSize:11, color:"#555", lineHeight:1.5 }}>💬 {c.note}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Alert list (demo) */}
            <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:14 }}>要フォロー対象</div>
              {[
                { name:"応募者C", shop:"マクドナルド 渋谷店", score:2, weeks:3 },
                { name:"応募者F", shop:"ガスト 中野店", score:2, weeks:5 },
              ].map((a,i)=>(
                <div key={i} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 0",
                  borderBottom:i<1?`1px solid ${T.border}`:"none" }}>
                  <span style={{ fontSize:22 }}>{EMOJIS[a.score-1]}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:12, fontWeight:600, color:T.text }}>{a.name}</div>
                    <div style={{ fontSize:10, color:T.sub }}>{a.shop}・勤務{a.weeks}週目</div>
                  </div>
                  <span style={{ fontSize:9, fontWeight:700, color:T.pass, background:`${T.pass}12`,
                    borderRadius:10, padding:"3px 8px" }}>介入推奨</span>
                </div>
              ))}
              <div style={{ marginTop:14, background:`${T.primary}0A`, border:`1px solid ${T.primary}22`,
                borderRadius:10, padding:"11px 13px" }}>
                <div style={{ fontSize:11, color:T.text, lineHeight:1.6 }}>
                  スコアが2回連続で低下した学生には、店長への1on1提案 → 改善なければプラットフォーム内の他店舗への異動提案を自動化します。
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── INQUIRIES ── */}
        {tab==="inquiries" && (
          <div style={{ background:"#fff", borderRadius:16, padding:"18px", border:`1px solid ${T.border}` }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
              <span style={{ fontSize:14, fontWeight:700, color:T.text }}>お問い合わせ</span>
              {data.inquiries.length>0 && (
                <span style={{ fontSize:10, fontWeight:700, color:"#B45309", background:"#FFF4E5",
                  borderRadius:20, padding:"3px 10px" }}>未対応 {data.inquiries.filter(q=>q.status==="未対応").length}</span>
              )}
            </div>
            {data.inquiries.length===0 ? (
              <div style={{ textAlign:"center", padding:"28px 0", color:T.sub }}>
                <div style={{ fontSize:28, marginBottom:8 }}>📭</div>
                <div style={{ fontSize:12 }}>お問い合わせはまだありません</div>
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {data.inquiries.map((q,i)=>(
                  <div key={i} style={{ border:`1px solid ${T.border}`, borderRadius:12, padding:"12px 14px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                      <span style={{ fontSize:10, fontWeight:700, color:T.primary, background:`${T.primary}12`,
                        borderRadius:8, padding:"2px 8px" }}>{q.category}</span>
                      <span style={{ fontSize:9, fontWeight:700, color:"#B45309", background:"#FFF4E5",
                        borderRadius:8, padding:"2px 8px" }}>{q.status}</span>
                      <span style={{ fontSize:9, color:T.sub, marginLeft:"auto" }}>
                        {new Date(q.at).toLocaleDateString("ja-JP",{month:"short",day:"numeric"})}
                      </span>
                    </div>
                    <div style={{ fontSize:12, color:T.text, lineHeight:1.6, marginBottom:6 }}>{q.message}</div>
                    {q.email && <div style={{ fontSize:10, color:T.sub, wordBreak:"break-all" }}>返信先: {q.email}</div>}
                  </div>
                ))}
              </div>
            )}
            <div style={{ fontSize:10, color:T.sub, marginTop:12, lineHeight:1.5 }}>
              ※ 利用者から送信されたお問い合わせがここに集約されます。
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ══ ROOT ════════════════════════════════════════════════════════════════════
export default function TenchoApp() {
  const [role, setRole] = useState(null);      // null until logged in
  const [page, setPage] = useState("login");
  const [booted, setBooted] = useState(false);

  // Restore session from Supabase
  useEffect(()=>{
    (async()=>{
      const res = await getCurrentUser();
      if (res && res.profile) {
        const r = res.profile.role;
        setRole(r);
        setPage(r==="manager" ? "dashboard" : r==="admin" ? "admin" : "search");
        if (r==="seeker" && res.user.email) await stSet("seeker_email", res.user.email);
      }
      setBooted(true);
    })();
  },[]);

  async function handleLogin(selectedRole, email, isNew=false) {
    if (email && selectedRole==="seeker") await stSet("seeker_email", email);
    setRole(selectedRole);
    if (selectedRole==="admin") { setPage("admin"); return; }
    if (isNew) {
      // 新規登録直後は、まず「ようこそ画面（ガイド）」を表示
      setPage("welcome");
    } else {
      setPage(selectedRole==="manager" ? "dashboard" : "search");
    }
  }

  async function handleLogout() {
    await signOut();
    setRole(null);
    setPage("login");
  }


  // nav wrapper: allow switching role from within (e.g. seeker registering a shop)
  function nav(target) {
    if (target==="__logout") { handleLogout(); return; }
    if (target==="__switch_manager") { setRole("manager"); setPage("dashboard"); stSet("session_role","manager"); return; }
    if (target==="__switch_seeker")  { setRole("seeker");  setPage("search");    stSet("session_role","seeker");  return; }
    setPage(target);
  }

  if (!booted) return (
    <div style={{ minHeight:"100vh", background:T.primary, display:"flex",
      alignItems:"center", justifyContent:"center" }}>
      <span style={{ fontSize:32, fontWeight:900, color:"#fff", letterSpacing:-1 }}>Tencho</span>
    </div>
  );

  return (
    <div style={{ fontFamily:"-apple-system,'Hiragino Sans',BlinkMacSystemFont,sans-serif",
      background:T.bg, minHeight:"100vh", display:"flex", justifyContent:"center" }}>
      <div style={{ width:"100%", maxWidth:480, minHeight:"100vh", position:"relative" }}>
        {page==="login"     && <LoginPage onLogin={handleLogin}/>}
        {page==="home"      && <HomePage    nav={nav}/>}
        {page==="manager"   && <ManagerPage nav={nav}/>}
        {page==="search"    && <SearchPage  nav={nav}/>}
        {page==="mypage"    && <MyPage      nav={nav}/>}
        {page==="profile"   && <SeekerProfilePage nav={nav}/>}
        {page==="dashboard" && <ManagerDashboard nav={nav}/>}
        {page==="admin"     && <AdminDashboard nav={nav}/>}
        {page==="terms"     && <TermsPage nav={nav} back={role==="manager"?"dashboard":"profile"}/>}
        {page==="privacy"   && <PrivacyPage nav={nav} back={role==="manager"?"dashboard":"profile"}/>}
        {page==="contact"   && <ContactPage nav={nav} back={role==="manager"?"dashboard":"profile"}/>}
        {page==="notifications" && <NotificationsPage nav={nav} back={role==="manager"?"dashboard":"search"}/>}
        {page==="welcome" && <GuidePage role={role} mode="welcome" nav={nav}
          onDone={()=>setPage(role==="manager" ? "manager" : "profile")}/>}
        {page==="guide" && <GuidePage role={role} mode="page" nav={nav} onDone={()=>{}}/>}
        {role && role!=="admin" && page!=="login" && page!=="home" && page!=="manager"
          && !["terms","privacy","contact","notifications"].includes(page) &&
          <BottomNav page={page} nav={nav} role={role}/>}
      </div>
    </div>
  );
}