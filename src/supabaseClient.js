// ============================================================================
// Tencho — Supabase データアクセス層
// このファイルを React アプリの src/ に置き、App.jsx から import して使います。
//
// 使い方（環境変数）:
//   .env.local に次の2行を書く（Vite の場合、VITE_ プレフィックス必須）
//     VITE_SUPABASE_URL=https://xxxx.supabase.co
//     VITE_SUPABASE_ANON_KEY=eyJhbGciOi...（anon public キー）
//   これらは Supabase ダッシュボード → Project Settings → API で確認できます。
//   anon キーは公開されても安全な設計（RLSで守る）なので、フロントに置いてOKです。
// ============================================================================

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ----------------------------------------------------------------------------
// 認証（Supabase Auth を使う。パスワードのハッシュ化・メール認証・再設定は
// Supabase 側が安全に処理してくれるので、自前で6桁コードを作る必要はありません）
// ----------------------------------------------------------------------------

// 新規登録。role は 'seeker' か 'manager'。
// Supabase の設定で「Confirm email」を有効にすると、確認メールが自動送信されます。
export async function signUp(email, password, role) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role } }, // user_metadata に role を保存
  });
  if (error) throw error;

  // profiles テーブルに行を作る（確認後のログイン時でもOKだが、ここで先に作っておく）
  if (data.user) {
    await supabase.from("profiles").upsert({
      id: data.user.id, role, email,
    });
    if (role === "seeker") await supabase.from("seekers").upsert({ id: data.user.id });
    if (role === "manager") await supabase.from("managers").upsert({ id: data.user.id });
  }
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await supabase.auth.signOut();
}

// パスワード再設定メールを送る（リンクを踏んで新パスワードを設定する流れ）
export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + "/reset-password",
  });
  if (error) throw error;
}

// 現在ログイン中のユーザーとロールを取得
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  let { data: profile } = await supabase
    .from("profiles").select("*").eq("id", user.id).single();

  // profileが無ければ作る（確認メール後の初回ログインなど）
  if (!profile) {
    const role = user.user_metadata?.role || "seeker";
    await supabase.from("profiles").upsert({ id: user.id, role, email: user.email });
    if (role === "seeker") await supabase.from("seekers").upsert({ id: user.id });
    if (role === "manager") await supabase.from("managers").upsert({ id: user.id });
    const res = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = res.data;
  }
  return { user, profile };
}

// ログイン状態の変化を監視（App のトップで使うと自動ログインが実現できる）
export function onAuthChange(callback) {
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
}

// ----------------------------------------------------------------------------
// データ読み書き（各テーブルの薄いラッパー）
// 既存アプリの stGet/stSet を、これらの関数呼び出しに置き換えていきます。
// ----------------------------------------------------------------------------

// ---- 求職者プロフィール ----
export async function getSeekerProfile(id) {
  const { data } = await supabase.from("seekers").select("*").eq("id", id).single();
  return data;
}
export async function saveSeekerProfile(id, p) {
  const row = {
    id,
    name: p.name, university: p.university, year: p.year, faculty: p.faculty, bio: p.bio,
    desired_genres: p.desiredGenres, desired_areas: p.desiredAreas,
    desired_pay: p.desiredPayMin ? Number(p.desiredPayMin) : null,
    desired_days: p.desiredDays, pr_tags: p.prTags, seeking: p.seeking,
    mbti_code: p.mbtiCode, mbti_values: p.mbtiValues,
    real_mbti: p.realMbti || null, updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("seekers").upsert(row);
  if (error) throw error;
}

// ---- 店長プロフィール ----
export async function getManager(id) {
  const { data } = await supabase.from("managers").select("*").eq("id", id).single();
  return data;
}
export async function getAllManagers() {
  const { data } = await supabase.from("managers").select("*").order("updated_at", { ascending: false });
  return data || [];
}
export async function saveManager(id, m) {
  const row = {
    id, name: m.name, shop: m.shop, genre: m.genre, area: m.area,
    pay: m.pay ? Number(m.pay) : null, retention: m.retention ? Number(m.retention) : null,
    years: m.years ? Number(m.years) : null, staff_count: m.staffCount ? Number(m.staffCount) : null,
    catchphrase: m.catchphrase, habit: m.habit, avoid: m.avoid, team_comments: m.teamComments,
    mbti_code: m.mbti?.code, mbti_values: m.mbti?.values,
    photo_url: m.photoUrl, store_photo_url: m.storePhotoUrl,
    recruiting: m.recruiting, recruit_roles: m.recruitRoles, updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from("managers").upsert(row);
  if (error) throw error;
}

// ---- LIKE / マッチ ----
export async function addLike(seekerId, managerId) {
  const { error } = await supabase.from("likes")
    .upsert({ seeker_id: seekerId, manager_id: managerId }, { onConflict: "seeker_id,manager_id" });
  if (error) throw error;
}
export async function getMyMatches(userId) {
  // 求職者・店長どちらでも自分が当事者のマッチを取得
  const { data } = await supabase.from("matches")
    .select("*").or(`seeker_id.eq.${userId},manager_id.eq.${userId}`)
    .order("created_at", { ascending: false });
  return data || [];
}
// マッチ成立時にメール通知を送る（Edge Function を呼ぶ）
export async function notifyMatch(matchId) {
  const { data, error } = await supabase.functions.invoke("send-match-email", {
    body: { matchId },
  });
  if (error) throw error;
  return data;
}

// ---- チャット ----
export async function getMessages(matchId) {
  const { data } = await supabase.from("messages")
    .select("*").eq("match_id", matchId).order("created_at", { ascending: true });
  return data || [];
}
export async function sendMessage(matchId, senderId, senderRole, body) {
  const { error } = await supabase.from("messages")
    .insert({ match_id: matchId, sender_id: senderId, sender_role: senderRole, body });
  if (error) throw error;
}
export async function markMessagesRead(matchId, myId) {
  // 自分宛（自分が送っていない）未読メッセージに read_at を立てる
  await supabase.from("messages").update({ read_at: new Date().toISOString() })
    .eq("match_id", matchId).is("read_at", null).neq("sender_id", myId);
}
// チャットのリアルタイム購読（新着メッセージを即受信）
export function subscribeMessages(matchId, onInsert) {
  return supabase.channel(`messages:${matchId}`)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` },
      (payload) => onInsert(payload.new))
    .subscribe();
}

// ---- コンディション ----
export async function addCondition(seekerId, managerId, scores, note) {
  const { error } = await supabase.from("conditions")
    .insert({ seeker_id: seekerId, manager_id: managerId, scores, note });
  if (error) throw error;
}
export async function getConditions(seekerId) {
  const { data } = await supabase.from("conditions")
    .select("*").eq("seeker_id", seekerId).order("created_at", { ascending: false });
  return data || [];
}

// ---- クチコミ ----
export async function getReviews(managerId) {
  const { data } = await supabase.from("reviews")
    .select("*").eq("manager_id", managerId).order("created_at", { ascending: false });
  return data || [];
}
export async function addReview(managerId, authorId, rating, tags, body) {
  const { error } = await supabase.from("reviews")
    .insert({ manager_id: managerId, author_id: authorId, rating, tags, body });
  if (error) throw error;
}

// ---- お問い合わせ ----
export async function addInquiry(userId, category, message, email) {
  const { error } = await supabase.from("inquiries")
    .insert({ user_id: userId, category, message, email });
  if (error) throw error;
}
export async function getInquiries() {
  const { data } = await supabase.from("inquiries")
    .select("*").order("created_at", { ascending: false });
  return data || [];
}

// ---- 運営: BAN ----
export async function getAllSeekers() {
  const { data } = await supabase.from("seekers")
    .select("*, profiles!inner(banned, email)");
  return data || [];
}
export async function setBanned(userId, banned) {
  const { error } = await supabase.from("profiles").update({ banned }).eq("id", userId);
  if (error) throw error;
}