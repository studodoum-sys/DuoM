import type { Locale } from "./i18n/config";

// Apart from the dictionaries: the last-resort screen (app/global-error.tsx) has no layout to hand it one.
export const ERROR_TEXT: Record<Locale, { title: string; body: string; contact: string; code: string; retry: string; home: string }> = {
  en: { title: "Something went wrong", body: "This page could not be shown. Please try again in a moment.", contact: "If it keeps happening, write to", code: "Error number", retry: "Try again", home: "Go to home" },
  ko: { title: "문제가 생겼어요", body: "이 페이지를 보여 주지 못했어요. 잠시 뒤 다시 시도해 주세요.", contact: "계속되면 알려 주세요:", code: "오류 번호", retry: "다시 시도", home: "홈으로" },
  ja: { title: "問題が発生しました", body: "このページを表示できませんでした。しばらくしてからもう一度お試しください。", contact: "続く場合はお知らせください:", code: "エラー番号", retry: "もう一度試す", home: "ホームへ" },
  zh: { title: "出了点问题", body: "无法显示此页面。请稍后重试。", contact: "如果问题持续出现，请告诉我们：", code: "错误编号", retry: "重试", home: "返回首页" },
};
