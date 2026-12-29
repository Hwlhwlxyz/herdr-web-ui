// local extensions (custom-docs/scratch-notes.md): the words of the scratch notes, in the four languages of the page, as
// upstream keeps those of a part beside it. words-languages.test.ts holds them to the same rules.
import { language } from "../../words.ts";

const en = {
  notes: "Scratch notes",
  close: "Close scratch notes",
  newNote: "New note",
  deleteNote: "Delete note",
  deleteAgain: "Click again to delete",
  list: "Notes",
  untitled: "Untitled",
  placeholder: "Write here, tidy it up, then copy it to an agent…",
  copyAll: "Copy all",
  copySelection: "Copy selection",
  copied: "Copied",
  refused: "Copy refused: press Ctrl+C",
  saved: "Saved in this browser",
  unsaved: "Not saved: browser storage is blocked or full",
  chars: (count: number) => `${count} chars`,
  resize: "Resize",
};
export type Words = typeof en;

const ko: Words = {
  notes: "임시 메모",
  close: "임시 메모 닫기",
  newNote: "새 메모",
  deleteNote: "메모 삭제",
  deleteAgain: "한 번 더 누르면 삭제돼요",
  list: "메모 목록",
  untitled: "제목 없음",
  placeholder: "여기에 쓰고 다듬은 뒤 에이전트에 복사해요…",
  copyAll: "모두 복사",
  copySelection: "선택한 부분 복사",
  copied: "복사했어요",
  refused: "자동으로 복사하지 못했어요. Ctrl+C를 눌러 주세요",
  saved: "이 브라우저에 저장했어요",
  unsaved: "저장하지 못했어요. 브라우저 저장소가 막혔거나 가득 찼어요",
  chars: (count) => `${count}자`,
  resize: "너비 조절",
};

const ja: Words = {
  notes: "一時メモ",
  close: "一時メモを閉じる",
  newNote: "新しいメモ",
  deleteNote: "メモを削除",
  deleteAgain: "もう一度押すと削除します",
  list: "メモ一覧",
  untitled: "無題",
  placeholder: "ここで書いて整えてから、エージェントにコピーします…",
  copyAll: "すべてコピー",
  copySelection: "選択部分をコピー",
  copied: "コピーしました",
  refused: "自動でコピーできません。Ctrl+C を押してください",
  saved: "このブラウザーに保存しました",
  unsaved: "保存できません。ブラウザーのストレージが無効か、いっぱいです",
  chars: (count) => `${count} 文字`,
  resize: "幅を変更",
};

const zh: Words = {
  notes: "临时笔记",
  close: "关闭临时笔记",
  newNote: "新建笔记",
  deleteNote: "删除笔记",
  deleteAgain: "再点一次确认删除",
  list: "笔记列表",
  untitled: "无标题",
  placeholder: "在这里先写、整理好，再复制给 Agent…",
  copyAll: "复制全部",
  copySelection: "复制选中",
  copied: "已复制",
  refused: "无法自动复制，请按 Ctrl+C",
  saved: "已保存在此浏览器",
  unsaved: "未保存：浏览器存储被禁用或已满",
  chars: (count) => `${count} 字`,
  resize: "调整宽度",
};

export const words: Words = language === "ko" ? ko : language === "ja" ? ja : language === "zh" ? zh : en;
