// 家計簿エントリを保存するための localStorage のキー
const STORAGE_KEY = "kakeiboEntries";

// DOM 要素の参照
const form = document.querySelector("#entry-form");
const tableBody = document.querySelector("tbody");
const totalAmount = document.querySelector("#total-amount");
const statusMessage = document.querySelector("#app-status");

// 現在の家計簿エントリ一覧
let entries = [];
// 保存データが読み込める状態かどうか（読み込み失敗時は登録を停止）
let storageReady = true;

// 引数が有効な家計簿エントリかどうかを検証する
function isEntry(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.date === "string" &&
    typeof value.item === "string" &&
    (value.note === undefined || typeof value.note === "string") &&
    (value.type === "expense" || value.type === "income") &&
    typeof value.amount === "number" &&
    Number.isSafeInteger(value.amount) &&
    value.amount >= 0
  );
}

// 状態メッセージを表示する
function showStatus(message) {
  statusMessage.textContent = message;
}

// localStorage から保存された家計簿エントリを読み込む
function loadEntries() {
  try {
    const savedEntries = localStorage.getItem(STORAGE_KEY);
    // 保存データがない場合は空配列を返す
    if (savedEntries === null) {
      return [];
    }

    const parsedEntries = JSON.parse(savedEntries);
    // 配列であり、すべての要素が有効なエントリであることを確認
    if (!Array.isArray(parsedEntries) || !parsedEntries.every(isEntry)) {
      throw new Error("保存データの形式が正しくありません。");
    }

    return parsedEntries;
  } catch (error) {
    // 読み込み失敗時は登録を停止し、既存データを保護する
    storageReady = false;
    showStatus(
      `保存データを読み込めませんでした。データを保護するため登録を停止しました。${error instanceof Error ? ` (${error.message})` : ""}`
    );
    return [];
  }
}

// 家計簿エントリを表に描画し、残高を計算して表示する
function renderEntries() {
  tableBody.replaceChildren();

  if (entries.length === 0) {
    // データがない場合は「登録なし」の行を表示
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = "登録されたデータはありません。";
    row.append(cell);
    tableBody.append(row);
  } else {
    // 各エントリを表の行として追加
    for (const entry of entries) {
      const row = document.createElement("tr");
      const values = [
        entry.date,
        entry.item,
        entry.type === "expense" ? "支出" : "収入",
        entry.amount.toLocaleString("ja-JP"),
        entry.note ?? "",
      ];

      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }

      tableBody.append(row);
    }
  }

  // 収入 - 支出 の残高を計算して表示
  const balance = entries.reduce(
    (total, entry) =>
      total + (entry.type === "income" ? entry.amount : -entry.amount),
    0
  );
  totalAmount.textContent = balance.toLocaleString("ja-JP");
}

// フォーム送信時の処理
form.addEventListener("submit", (event) => {
  event.preventDefault();

  // 保存データが読み込めない場合は登録を停止
  if (!storageReady) {
    return;
  }

  // フォームから入力値を取得
  const formData = new FormData(form);
  const item = String(formData.get("item")).trim();
  const note = String(formData.get("note")).trim();
  const amount = Number(formData.get("amount"));
  const type = formData.get("type");

  // 入力値の検証（品目必須、金額は0以上の整数）
  if (item === "" || !Number.isSafeInteger(amount) || amount < 0) {
    showStatus("品目と0以上の整数の金額を入力してください。");
    return;
  }

  // 新規エントリを作成し、既存エントリに追加
  const newEntry = {
    date: String(formData.get("date")),
    item,
    note,
    type,
    amount,
  };
  const updatedEntries = [...entries, newEntry];

  // 更新後のエントリを localStorage に保存
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));
  } catch (error) {
    // 保存失敗時はエントリを更新せず、ユーザーに通知
    showStatus(
      `データを保存できませんでした。入力内容は登録されていません。${error instanceof Error ? ` (${error.message})` : ""}`
    );
    return;
  }

  // 保存に成功したら状態を更新し、UI を再描画
  entries = updatedEntries;
  renderEntries();
  form.reset();
  showStatus("家計簿に登録しました。");
});

// 初期化: 保存データを読み込み、画面を描画
entries = loadEntries();
renderEntries();
